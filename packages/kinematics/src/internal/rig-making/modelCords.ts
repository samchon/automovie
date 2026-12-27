import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelLine,
  IAutoMovieModelPlace,
  IAutoMovieQuaternion,
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsCordMechanics } from "@automovie/physics";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { contactLink } from "./contactLink";
import { cordPointsFit } from "./cordPointsFit";
import { looseId } from "./looseId";
import { rigFinding } from "./rigFinding";
import { rigLosses } from "./rigLosses";
import { rigProperty } from "./rigProperty";
import { siteId } from "./siteId";

/**
 * Dimensionless relative length tolerance (1e-9, i.e., 1 nm per metre, ~4.5e6 binary64 ulps)
 * absorbing rigid-transform and vector-distance rounding when comparing rest length against
 * anchor separation across metre-scale models.
 */
const ROUNDING: number = 1e-9;

/** The axes of the model. */
const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Make a cord of each line of a model whose matter and length are stated.
 *
 * Its rest shape is the line without a load: straight and in its whole length. Where it
 * hangs is no datum of the rig, but follows from the links that hold it, each at the place
 * in its own frame at which the line is made fast. What runs on beyond a site hangs free,
 * so the site holds an inner point.
 *
 * It is divided into pieces of half the length `(B / w)^(1/3)`, at which a cord of the
 * stiffness `B` and the weight `w` for each metre bends under it, or of 1/32 of its length
 * where that is longer. A stated `deviation` makes the pieces as short as the curve needs
 * in which a limp line would hang there at rest. A stiff line is pressed into another curve,
 * and a joint that moves changes it. So a warning tells how long the pieces are and what they
 * miss.
 *
 * A flat line bends over its flat side by its stated stiffness. Within that side it is taken as
 * even matter, whose resistance is greater by the square of the width over the thickness. It
 * touches others with half of its thickness, also where it stands on its edge. A warning tells both. A line that makes no cord is named in a warning. One that is
 * shorter than the distance of what holds it, and does not stretch, is reported and gets
 * that distance as its length.
 *
 * @param riding The parts that ride each link.
 * @param sites The sites of the model, those of a limp part already on it.
 * @param limp Ids of the parts that are matter of their own.
 * @param taken Ids of the links and the sites.
 */
export function modelCords(
  source: IModelSource,
  tree: IModelTree,
  riding: ReadonlyMap<string, readonly string[]>,
  sites: readonly IAutoMovieRigSite[],
  limp: ReadonlySet<string>,
  taken: ReadonlySet<string>,
  report: IRigFinding[],
): readonly IAutoMovieRigLooseCord[] {
  const losses: [name: string, reason: string][] = [];
  const stated: ReadonlySet<string> = new Set(
    (source.statedRig?.loose ?? []).map((part) => part.id),
  );
  let frames: ReadonlyMap<string, IAutoMovieRigidTransform> | undefined;
  let carriers: ReadonlyMap<string, string> | undefined;
  let contacts: Map<string, IAutoMovieModelPlace> | undefined;
  let joints: ReadonlySet<string> | undefined;
  let loose: ReadonlySet<string> | undefined;
  let toRoot: ReturnType<typeof AutoMovieGeometryRigidTransform.preparePoint> | undefined;
  let turnToRoot: ReturnType<typeof AutoMovieGeometryRigidTransform.prepareLocalDirection> | undefined;
  const cords: readonly IAutoMovieRigLooseCord[] = source.lines.flatMap(
    (line, index): readonly IAutoMovieRigLooseCord[] => {
      if (stated.has(line.id)) return [];
      const cord: IAutoMovieRigLooseCord | string | null = lay(line, index);
      if (cord === null) return [];
      if (typeof cord !== "string") return [cord];
      losses.push([line.id, cord]);
      return [];
    },
  );
  report.push(...rigLosses(losses));
  return cords;

  /** A missing cord returns a reason, or null when its fault is already reported. */
  function lay(
    line: IAutoMovieCompiledModel.ILine,
    index: number,
  ): IAutoMovieRigLooseCord | string | null {
    const { matter, length, deviation } = line;
    const read = (result: IAutoMovieStagingResult<number>): number | null =>
      rigProperty(report, ["lines", index], result);
    if (line.through)
      return "A line that passes guides or round bodies is drawn along them and hangs by its length only.";
    if (matter === null || length === null)
      return "A line that states no matter or no length of its own is drawn between its ends only.";
    const mass: number = source.masses[line.id] ?? 0;
    if (mass <= 0)
      return "A line without a mass is drawn between its ends only.";
    const from = endOf(line.from);
    const to = from === null ? null : endOf(line.to);
    if (from === null || to === null)
      return "A line that is made fast to no rigid part is drawn between its ends only.";
    const apart: number = AutoMovieGeometryVector3.distance(from.at, to.at);
    const { left, short, free, whole } = AutoMoviePhysicsCordMechanics.fitLength(
      {
        length,
        before: from.beyond,
        after: to.beyond,
        apart,
        stretchable: matter.stretch !== null,
      },
    );
    if (short)
      report.push(rigFinding({
        kind: "conflict",
        segments: ["lines", index],
        value: line.id,
        expected: `A line of at least ${apart + from.beyond + to.beyond} m, or one whose matter stretches`,
        reason: `"${line.id}" has ${left} m between two holds that are ${apart} m apart at rest. The rig gives it ${whole} m.`,
        fix: "State its true length, bring the holds together, or state how its matter stretches.",
      }));
    if (free <= 0) return null;
    const density: number = AutoMoviePhysicsCordMechanics.density({
      mass,
      spread: 0,
      length: whole,
    });
    // A stretched line hangs taut at the anchor separation. Its mass still
    // belongs to the unstretched length.
    const curvature: number | null = read(
      AutoMoviePhysicsCordMechanics.catenaryCurvature({
        from: from.at,
        to: to.at,
        length: Math.max(free, apart),
      }),
    );
    const bending: number | null = read(
      AutoMoviePhysicsCordMechanics.pieceLengthForBending({
        bend: matter.bend,
        density,
        gravity: AutoMovieGeometryGravity.STANDARD,
        whole,
      }),
    );
    const limit: number | null = deviation === undefined || curvature === null
      ? Infinity
      : read(
          AutoMoviePhysicsCordMechanics.pieceLengthForDeviation({
            curvature,
            deviation,
          }),
        );
    const radius: number | null = line.section === null
      ? line.radius
      : read(
          AutoMoviePhysicsCordMechanics.equivalentCircularRadius(line.section),
        );
    if (
      curvature === null ||
      bending === null ||
      limit === null ||
      radius === null
    )
      return null;
    const { counts, points } = AutoMoviePhysicsCordMechanics.divide({
      lengths: [from.beyond, free, to.beyond],
      bending,
      limit,
      type: "line",
    });
    if (!cordPointsFit(points, report, ["lines", index])) return null;
    const before: number = counts[0]!;
    const inside: number = counts[1]!;
    const after: number = counts[2]!;
    const error: number | null = read(
      AutoMoviePhysicsCordMechanics.chordError({
        curvature,
        piece: free / inside,
      }),
    );
    if (error === null) return null;
    const steps: readonly number[] = [
      ...evenly(from.beyond, before),
      ...evenly(free, inside),
      ...evenly(to.beyond, after),
    ];
    const along: IAutoMovieVector3 = apart > whole * ROUNDING
      ? AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.subtract(to.at, from.at),
          1 / apart,
        )
      : { x: 1, y: 0, z: 0 };
    let way: number = 0 - from.beyond;
    const rest: readonly IAutoMovieVector3[] = [0, ...steps].map((step) => {
      way += step;
      return AutoMovieGeometryVector3.addScaled(from.at, along, way);
    });
    losses.push([
      line.id,
      `${deviation === undefined ? "It states no deviation." : `Its deviation of ${deviation} m is kept for a limp line at rest.`} Its pieces are up to ${steps.reduce((largest, step) => Math.max(largest, step), 0)} m long and miss the curve in which a limp line would hang there at rest by up to ${error} m.`,
    ]);
    const flat: IAutoMovieRigLooseCord.IFlat | null = line.section === null
      ? null
      : flatOf(line.section, from.axes, along, matter.bend, steps.length, index);
    if (line.section !== null)
      losses.push([line.id, `${flat === null ? "Without a usable transverse bending section, it bends to all sides alike and touches others as a round cord of the same cross section." : `It is taken as even matter, so it touches others with half of its thickness, also where it stands on its edge, and resists a bend within its flat side by ${flat.bend} N m².`}`]);
    return {
      type: "cord",
      id: looseId(line.id, taken),
      closed: false,
      rest: Float64Array.from(
        rest.flatMap((point) => AutoMovieGeometryVector3.toTuple(
          (toRoot ??= AutoMovieGeometryRigidTransform.preparePoint(
            AutoMovieGeometryRigidTransform.inverse(tree.frames.get(tree.root)!),
          ))(point),
        )),
      ),
      fixed: fixedBy([
        [from, before],
        [to, before + inside],
      ]),
      material: `${line.id}#surface`,
      radius,
      density,
      stretch: matter.stretch,
      bend: matter.bend,
      twist: matter.twist,
      damping: matter.damping,
      ...(flat === null ? {} : { flat }),
    };
  }

  /** The flat side needs a transverse width and a representable bending rigidity. */
  function flatOf(
    { width, thickness, across }: IAutoMovieModelLine.ISection,
    axes: IAutoMovieQuaternion,
    along: IAutoMovieVector3,
    bend: number,
    count: number,
    index: number,
  ): IAutoMovieRigLooseCord.IFlat | null {
    const wide: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryQuaternion.rotateVector(axes, across),
    );
    const out: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(along, wide);
    const size: number = AutoMovieGeometryVector3.length(out);
    if (size <= ROUNDING) return null;
    const rigidity: number | null = rigProperty(
      report,
      ["lines", index, "section"],
      AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity({
        bend,
        width,
        thickness,
      }),
    );
    if (rigidity === null) return null;
    turnToRoot ??=
      AutoMovieGeometryRigidTransform.prepareLocalDirection(tree.frames.get(tree.root)!);
    const side: readonly number[] = AutoMovieGeometryVector3.toTuple(
      turnToRoot(AutoMovieGeometryVector3.scale(out, 1 / size)),
    );
    return {
      out: Float64Array.from({ length: 3 * count }, (_, k) => side[k % 3]!),
      thickness,
      bend: rigidity,
    };
  }

  /** Where an end is made fast, or `null` where nothing rigid holds it. */
  function endOf(end: IAutoMovieCompiledModel.ILineEnd): ICordEnd | null {
    if (end.type === "affordance") {
      if (!contacts) {
        contacts = new Map();
        for (const place of source.affordances) {
          const { id } = place;
          if (!contacts.has(id)) contacts.set(id, place);
        }
      }
      const contact = contacts.get(end.affordance);
      if (contact === undefined) return null;
      loose ??=
        new Set(sites.flatMap((site) => site.on.type === "loose" ? [site.id] : []));
      if (loose.has(siteId(tree, contact.id))) return null;
      joints ??= new Set(source.joints.map(({ id }) => id));
      return {
        link: contactLink(contact, joints, tree),
        at: contact.frame.translation,
        axes: contact.frame.rotation,
        beyond: end.overhang ?? 0,
      };
    }
    if (end.part === null)
      return { link: tree.root, at: end.at, axes: UPRIGHT, beyond: 0 };
    carriers ??= new Map([...riding].flatMap(([link, parts]) =>
      parts.map((part): readonly [string, string] => [part, link]),
    ));
    const link: string | undefined = carriers.get(end.part);
    if (link === undefined || limp.has(end.part)) return null;
    frames ??=
      new Map(source.features.map(({ partId, frame: { translation, rotation } }) =>
        [partId, { position: translation, rotation }]));
    const frame: IAutoMovieRigidTransform | undefined = frames.get(end.part);
    if (frame === undefined) return null;
    return {
      link,
      at: AutoMovieGeometryRigidTransform.preparePoint(frame)(end.at),
      axes: frame.rotation,
      beyond: 0,
    };
  }

  /** Each held point on its link, at the place where the line is made fast to it. */
  function fixedBy(
    held: readonly (readonly [end: ICordEnd, point: number])[],
  ): readonly IAutoMovieRigLooseMatter.IFixed[] {
    return [...new Set(held.map(([{ link }]) => link))].map((link) => {
      const toLink = AutoMovieGeometryRigidTransform.prepareLocalPoint(
        tree.frames.get(link)!,
      );
      const own: readonly (readonly [end: ICordEnd, point: number])[] = held.filter(
        ([end]) => end.link === link,
      );
      return {
        link,
        points: Uint32Array.from(own, ([, point]) => point),
        at: Float64Array.from(
          own.flatMap(([{ at }]) =>
            AutoMovieGeometryVector3.toTuple(toLink(at)),
          ),
        ),
      };
    });
  }
}

/** Where a cord is made fast. */
interface ICordEnd {
  /** Id of the link. */
  readonly link: string;

  /** The place in the model at rest. */
  readonly at: IAutoMovieVector3;

  /** The axes in the model in which the end states a direction. */
  readonly axes: IAutoMovieQuaternion;

  /** How far the line runs on beyond it, metres. */
  readonly beyond: number;
}

/** A length in equal steps. */
function evenly(length: number, count: number): readonly number[] {
  return Array.from({ length: count }, () => length / count);
}
