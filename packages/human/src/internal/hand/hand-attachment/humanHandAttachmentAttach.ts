import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewSection,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitWalk,
  IAutoMovieHumanHandAttachment,
  IAutoMovieHumanHandParent,
  IAutoMovieViewPart,
  IAutoMovieViewSection,
} from "@automovie/interface";

import { humanHandParentReadLocate } from "../hand-parent-read/humanHandParentReadLocate";
import { humanHandParentReadSection } from "../hand-parent-read/humanHandParentReadSection";
import { humanHandVectorAcross } from "../hand-vector/humanHandVectorAcross";

/**
 * Consume the parent's actual chord and whole fullness for the proximal skin.
 * The root closure may move along the same first-bone line into the parent;
 * generating skeletal joints and all distal joint/skin apex positions stay.
 */
export function humanHandAttachmentAttach(
  parent: IAutoMovieHumanHandParent.IOutput,
  input: IAutoMovieHumanDigitWalk.IInput,
): IAutoMovieHumanHandAttachment.IAttached {
  const joint: AutoMovieVector3Tuple = input.centres[0]!;
  const first: AutoMovieVector3Tuple = input.centres[1]!;
  const length: number = AutoMovieGeometrySolidVector.norm(
    AutoMovieGeometrySolidVector.sub(first, joint),
  );
  if (length <= 0)
    throw new Error(`The ${input.name} first bone has no direction`);
  const tangent: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    AutoMovieGeometrySolidVector.sub(first, joint),
    1 / length,
  );
  const { root, section, jointSection }: Placement = inside(
    parent,
    joint,
    tangent,
    length,
    input.name,
  );
  const chordV: [number, number] = chord(section);
  const u: AutoMovieVector3Tuple = humanHandVectorAcross(input.dorsal, tangent);
  if (AutoMovieGeometrySolidVector.norm(u) <= 0)
    throw new Error(`No actual dorsal frame for ${input.name}`);
  const v: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(u, tangent);
  const dorsalChord: IAutoMovieHumanHandAttachment.IConnection["dorsalChord"] =
    {
      lower: edge(
        parent,
        root,
        AutoMovieGeometrySolidVector.scale(u, -1),
        section,
        -1,
      ),
      upper: edge(parent, root, u, section, 1),
    };
  const lower: number = dorsalChord.lower.ordinate;
  const upper: number = dorsalChord.upper.ordinate;
  if (lower >= 0 || upper <= 0)
    throw new Error(
      `The ${input.name} parent chord does not hold its dorsal axis`,
    );
  const quarterRays: IAutoMovieHumanHandAttachment.IConnection["quarterRays"] =
    [0, 1, 2, 3].map((q: number): IAutoMovieHumanHandAttachment.IEdge => {
      const phi: number = ((q + 0.5) * Math.PI) / 2;
      const direction: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(u, Math.cos(phi)),
        AutoMovieGeometrySolidVector.scale(v, Math.sin(phi)),
      );
      return edge(parent, root, direction, section, 1);
    }) as IAutoMovieHumanHandAttachment.IConnection["quarterRays"];
  const phases: IAutoMovieHumanHandAttachment.Quarters = quarterRays.map(
    (ray: IAutoMovieHumanHandAttachment.IEdge): number => {
      const angle: number = Math.atan2(
        ray.inside.local[1],
        ray.inside.local[0],
      );
      return angle < 0 ? angle + 2 * Math.PI : angle;
    },
  ) as IAutoMovieHumanHandAttachment.Quarters;
  const quarters: [number, number, number, number] = phases.map(
    (phase: number): number => Math.floor(phase / (Math.PI / 2)) % 4,
  ) as [number, number, number, number];
  const shoulders: IAutoMovieHumanHandAttachment.Quarters = quarterRays.map(
    (ray: IAutoMovieHumanHandAttachment.IEdge, q: number): number =>
      ray.inside.values.shoulders[quarters[q]!]!,
  ) as IAutoMovieHumanHandAttachment.Quarters;
  const near: IAutoMovieHumanDigitWalk.ISiteLaw = input.law("joint 1");
  const shaft: IAutoMovieHumanDigitWalk.ISiteLaw = input.law("shaft 0");
  // ESTIMATE: bury the first regular section inside the palm. A
  // homothety by 1/sqrt(2) halves the section area and preserves the
  // dorsal split and quarter shapes. Limit it further to the measured
  // shaft envelope. The original chord itself touches the parent at
  // both ends and leaves no inward support for tracing the fold.
  // At the outside fingers the palm can end well before the nominal
  // half-breadth. Fit the section box to both sides and its four corners
  // in the child's plane, retaining the same area reserve at each exit.
  let support: number = 1;
  for (const across of [-near.breadth / 2, near.breadth / 2])
    for (const depth of [lower, 0, upper]) {
      const ray: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(u, depth),
        AutoMovieGeometrySolidVector.scale(v, across),
      );
      const span: number = Math.hypot(across, depth);
      const exit: IAutoMovieHumanHandAttachment.IEdge = edge(
        parent, root, AutoMovieGeometrySolidVector.scale(ray, 1 / span), section, 1,
      );
      support = Math.min(support, exit.bracket[0] / span);
    }
  const inset: number = Math.min(
    Math.SQRT1_2 * support,
    shaft.depth / (upper - lower),
    shaft.breadth / near.breadth,
  );
  const physical2: boolean = [
    section,
    dorsalChord.lower.inside,
    dorsalChord.upper.inside,
    ...quarterRays.map(
      (
        ray: IAutoMovieHumanHandAttachment.IEdge,
      ): IAutoMovieHumanHandAttachment.ISection => ray.inside,
    ),
  ].every(
    (reading: IAutoMovieHumanHandAttachment.ISection): boolean =>
      reading.jets.success && reading.axisJet !== null,
  );
  const proximal: IAutoMovieHumanHandAttachment.IConnection["proximal"] = {
    breadth: near.breadth * inset,
    depth: (upper - lower) * inset,
    dorsal: upper / (upper - lower),
    shoulder: shoulders[0],
    shoulders,
    ...(physical2
      ? {
          jets: [0, 1, 2, 3].map((): { first: number; second: number } => ({
            first: 0,
            second: 0,
          })) as NonNullable<IAutoMovieHumanDigitWalk.ISiteLaw["jets"]>,
          shoulderJets: [0, 1, 2, 3].map(
            (): { first: number; second: number } => ({
              first: 0,
              second: 0,
            }),
          ) as IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IKnot["jet"]>,
        }
      : {}),
  };
  const attachment: IAutoMovieHumanHandAttachment.IConnection = {
    name: input.name,
    parent,
    joint,
    jointSection,
    root,
    section,
    chordV,
    dorsalChord,
    quarterRays,
    childFrame: { u, v, tangent },
    phases,
    quarters,
    parameterMap: {
      parentStation: section.station,
      depthStations: [
        dorsalChord.lower.inside.station,
        dorsalChord.upper.inside.station,
      ],
      quarterStations: quarterRays.map(
        (ray: IAutoMovieHumanHandAttachment.IEdge): number =>
          ray.inside.station,
      ) as IAutoMovieHumanHandAttachment.Quarters,
      first: 0,
      second: 0,
    },
    proximal,
    measuredShaft: shaft,
  };
  return {
    ...input,
    centres: [root, ...input.centres.slice(1)],
    attachment,
    law: (site: string): IAutoMovieHumanDigitWalk.ISiteLaw =>
      site === "base" ? attachment.proximal : input.law(site),
  };
}

/**
 * Selected skin datum and the original joint's separate coordinate
 * availability.
 */
interface Placement {
  /**
   * Supported source skin root, calibration mm.
   */
  root: AutoMovieVector3Tuple;
  /**
   * Actual parent material section at that root.
   */
  section: IAutoMovieHumanHandAttachment.ISection;
  /**
   * Original anatomical joint coordinate, with unavailability preserved.
   */
  jointSection: IAutoMovieHumanHandAttachment.ISection | null;
}

/**
 * The parent depth chord is along +v at fixed radial +u, not the old +u span.
 */
function chord(
  section: IAutoMovieHumanHandAttachment.ISection,
): [number, number] {
  const shape: IAutoMovieViewSection.ISection =
    humanHandParentReadSection(section.values);
  const across: number = section.local[0];
  if (
    across <= -section.values.extents[2]! ||
    across >= section.values.extents[0]!
  )
    throw new Error(
      "The hand attachment is outside the actual radial supports",
    );
  function horizontal(phase: number): number {
    return AutoMovieGeometryViewSection.radius(shape, phase)[0] * Math.cos(phase);
  }
  const result: number[] = [];
  for (const from of [0, Math.PI]) {
    const phase: number | null = AutoMovieGeometryIllinois.root(
      (angle: number): number => horizontal(angle) - across,
      from,
      from + Math.PI,
      1e-9,
      100,
    );
    if (phase === null || Math.abs(horizontal(phase) - across) > 1e-7)
      throw new Error("The actual hand-parent depth chord failed its residual");
    result.push(
      AutoMovieGeometryViewSection.radius(shape, phase)[0] * Math.sin(phase),
    );
  }
  return [Math.min(...result), Math.max(...result)];
}

/**
 * Bracket an actual parent exit along one child-depth ray, including the
 * parent's changing planes.
 *
 * The search bisects on its own rather than calling
 * `AutoMovieGeometryMath.bracketedCrossing`, for two reasons. A reading may be
 * unavailable where the parent has no normal coordinate, and the bisection
 * treats it as outside; the engine crossing needs a numeric reading at every
 * probe. The caller also consumes the parent sections read at both bracket
 * ends, which the engine crossing does not return. The bisection stops at a
 * 1e-7 mm bracket and refuses after 96 halvings instead of returning an
 * unconverged bracket.
 */
function edge(
  parent: IAutoMovieHumanHandParent.IOutput,
  root: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  initial: IAutoMovieHumanHandAttachment.ISection,
  sign: 1 | -1,
): IAutoMovieHumanHandAttachment.IEdge {
  function at(distance: number): IAutoMovieHumanHandAttachment.ISection | null {
    return humanHandParentReadLocate(
      parent,
      AutoMovieGeometrySolidVector.add(
        root,
        AutoMovieGeometrySolidVector.scale(direction, distance),
      ),
    );
  }
  let low: number = 0;
  let high: number = Math.min(...initial.values.extents);
  let inside: IAutoMovieHumanHandAttachment.ISection = initial;
  let outside: IAutoMovieHumanHandAttachment.ISection | null = at(high);
  for (let step: number = 0; outside !== null && outside.margin > 0; step++) {
    if (step === 64)
      throw new Error("The actual hand-parent ray has no exit bracket");
    low = high;
    inside = outside;
    high *= 2;
    outside = at(high);
  }
  if (outside === null) {
    for (const station of parent.domain) {
      const pole: IAutoMovieHumanHandAttachment.ISection | null =
        humanHandParentReadLocate(parent, parent.part.axis.at(station).origin);
      if (pole?.kind !== "pole") continue;
      const delta: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        pole.frame.origin,
        root,
      );
      const distance: number = AutoMovieGeometrySolidVector.dot(delta, direction);
      if (
        distance >= low &&
        distance <= high &&
        AutoMovieGeometrySolidVector.norm(
          AutoMovieGeometrySolidVector.sub(
            delta,
            AutoMovieGeometrySolidVector.scale(direction, distance),
          ),
        ) <= 1e-9
      ) {
        high = distance;
        outside = pole;
        break;
      }
    }
  }
  for (let step: number = 0; outside === null; step++) {
    if (step === 96 || high - low <= 1e-7)
      throw new Error(
        "The actual parent ray has no qualified boundary before an unavailable normal coordinate",
      );
    const middle: number = (low + high) / 2;
    const reading: IAutoMovieHumanHandAttachment.ISection | null = at(middle);
    if (reading === null) high = middle;
    else if (reading.margin > 0) {
      low = middle;
      inside = reading;
    } else {
      high = middle;
      outside = reading;
    }
  }
  for (let step: number = 0; high - low > 1e-7; step++) {
    if (step === 96)
      throw new Error("The actual hand-parent exit bracket did not converge");
    const middle: number = (low + high) / 2;
    const reading: IAutoMovieHumanHandAttachment.ISection | null = at(middle);
    if (reading === null)
      throw new Error(
        "The actual parent boundary bracket contains an unavailable normal coordinate",
      );
    if (reading.margin > 0) {
      low = middle;
      inside = reading;
    } else {
      high = middle;
      outside = reading;
    }
  }
  return {
    direction: AutoMovieGeometrySolidVector.scale(direction, sign),
    ordinate: (sign * (low + high)) / 2,
    bracket: [sign * low, sign * high],
    inside,
    outside,
  };
}

/**
 * Keep an interior joint; otherwise select the best supported candidate on its
 * proximal first-bone extension.
 */
function inside(
  parent: IAutoMovieHumanHandParent.IOutput,
  joint: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
  length: number,
  name: string,
): Placement {
  const initial: IAutoMovieHumanHandAttachment.ISection | null =
    humanHandParentReadLocate(parent, joint);
  if (initial !== null && initial.margin > 0)
    return { root: joint, section: initial, jointSection: initial };
  let root: AutoMovieVector3Tuple | null = null;
  let chosen: IAutoMovieHumanHandAttachment.ISection | null = null;
  let margin: number = 0;
  for (let index: number = 1; index <= 64; index++) {
    const point: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
      joint,
      AutoMovieGeometrySolidVector.scale(tangent, (-length * index) / 64),
    );
    const section: IAutoMovieHumanHandAttachment.ISection | null =
      humanHandParentReadLocate(parent, point);
    if (section !== null && section.margin > margin) {
      root = point;
      chosen = section;
      margin = section.margin;
    }
  }
  if (root === null || chosen === null)
    throw new Error(
      `The ${name} first-bone line has no supported interior arm/palm attachment`,
    );
  return { root, section: chosen, jointSection: initial };
}
