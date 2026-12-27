import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieEntity,
  IAutoMovieLinkBody,
  IAutoMovieModelAnchor,
  IAutoMovieModelProducts,
  IAutoMovieModelRig,
  IAutoMoviePhysicalShape,
  IAutoMovieRigCoupling,
  IAutoMovieRigSymmetry,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { combineMassProperties } from "../physical-mass-properties/combineMassProperties";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity } from "../rigid-transforms/transform";
import { multiply, rotateVector } from "../rotation/quaternion";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelInput } from "./IModelInput";
import type { IModelMirror } from "./IModelMirror";
import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";
import type { INestedRig } from "./INestedRig";
import type { ModelIssues } from "./ModelIssues";
import { NoFloorContact } from "./NoFloorContact";
import { invertFrame } from "./invertFrame";
import { joinStatedRigs } from "./joinStatedRigs";
import { mirrorAxis } from "./mirrorAxis";
import { mirrorHolds } from "./mirrorHolds";
import { modelFormings } from "./modelFormings";
import type { modelJoints } from "./modelJoints";
import { modelPartName } from "./modelPartName";
import { nestStatedRig } from "./nestStatedRig";
import type { placeModel } from "./placeModel";

/**
 * Use the same rest frames and component moments for motion, contact and drawing. A link
 * or a site that cannot be read is told, and the entity is made of the rest.
 *
 * @param nested What the models that stand in this one state for their rigs.
 */
export function modelEntity(
  input: IModelInput, layout: ReturnType<typeof placeModel>, pieces: readonly IModelPiece[],
  assembly: ReturnType<typeof modelJoints>, moments: IModelRecord["moments"],
  solids: ReadonlyMap<string, readonly IAutoMoviePhysicalShape[]>, restitution: number | null, issues: ModelIssues,
  nested: readonly INestedRig[] = [],
): Pick<IAutoMovieEntity, "sites"> & {
  entity: IAutoMovieEntity | null;
  statedRig: IAutoMovieModelProducts.IStatedRig | null;
} {
  const { joints, frames, owners, affordances } = assembly;
  const stem: string | undefined = input.rig?.root;
  let root: string = stem ?? "root";
  if (stem !== undefined && (frames.has(root) || owners.has(root)))
    issues.tell("model.entity", "unsupported", ["rig", "root"],
      `The root ${root} must be fixed and distinct from joint ids`, root);
  while (frames.has(root)) root = "#" + root;
  const stated: IAutoMovieTransform | undefined = stem === undefined
    ? undefined
    : issues.attempt("model.entity", ["rig", "root"], () =>
        layout.anchor({ part: stem }),
      );
  const rest: IAutoMovieTransform = stated ?? identity();
  const local: Map<string, IAutoMovieTransform> = new Map([
    [root, invertFrame(rest)],
  ]);
  const sites: IAutoMovieEntity["sites"] = [];
  const requested: boolean = stem !== undefined ||
    joints.some((joint) => joint.kind === "ball");
  for (const joint of joints)
    local.set(joint.id, invertFrame(frames.get(joint.id)!));
  const entity: IAutoMovieEntity = {
    id: input.id,
    root: { id: root, frame: rigid(rest) },
    bodies: [],
    sites,
  };
  for (const site of affordances) {
    const link: string = frames.has(site.id) ? site.id : (site.rides ?? root);
    const inverse = local.get(link);
    if (!inverse) throw new RangeError(`Missing carrier ${link} of ${site.id}`);
    entity.sites.push({
      id: site.id,
      link,
      affordance: { ...site, frame: compose(inverse, site.frame) },
    });
  }
  const statedRig: IAutoMovieModelProducts.IStatedRig | null = joinStatedRigs([
    ...nested.map((one) => {
      const link: string = one.owner ?? root;
      return nestStatedRig(one, link, rigid(compose(local.get(link)!, one.frame)),
        rigid(compose(local.get(root)!, one.frame)));
    }),
    ...(assembly.ties.length ? [{ couplings: assembly.ties }] : []),
    ...(input.formings?.length ? [modelFormings(input.formings)] : []),
    ...(input.rig ? [stateRig(input.rig)] : []),
    ...(layout.images.mirrors.length ? [{ symmetries: layout.images.mirrors.map(symmetry) }] : []),
  ]);
  if (!requested) return { sites, entity: null, statedRig };
  const parents: ReadonlyMap<string, string | null> = new Map([
    [root, null],
    ...joints.map(({ id, parent }): [string, string] => [id, parent ?? root]),
  ]);
  const driven: Set<string> = new Set();
  const lines = new Set(input.lines.map((line) => line.id));
  const groups: Map<string, string[]> = new Map();
  for (const piece of pieces) {
    const element = piece.element;
    if (lines.has(element.id)) continue;
    if (element.shape.type === "skin") {
      if (owners.has(element.id)) issues.tell("model.entity", "unsupported", layout.partPath(element.id),
        "A part skin cannot also ride a single joint", element.id);
      continue;
    }
    const rate = element.massPer &&
      ("metre" in element.massPer ? element.massPer.metre : element.massPer.squareMetre);
    if (
      element.share === 0 ||
      element.mass === 0 ||
      element.density === 0 ||
      rate === 0
    )
      driven.add(piece.part.id);
    const link = owners.get(piece.part.id) ??
      owners.get(piece.element.id) ??
      root;
    let group = groups.get(link);
    if (!group) groups.set(link, group = []);
    group.push(piece.part.id);
  }
  for (const link of parents.keys()) {
    const parts = groups.get(link);
    if (!parts) continue;
    const rows: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
    for (const part of parts)
      if (Object.hasOwn(moments, part)) rows.push(moments[part]!);
    const frame = local.get(link)!;
    const inverse = { position: frame.translation, rotation: frame.rotation };
    const move = prepareCompose(inverse);
    const shapes: IAutoMoviePhysicalShape[] = [];
    for (const id of parts) for (const shape of solids.get(id) ?? [])
      shapes.push({ ...shape, transform: move(shape.transform) });
    if (!rows.length) {
      const still: boolean = parts.every((id) => driven.has(id));
      if (!still && link === root && !shapes.length) continue;
      // What took the mass away is told already where the parts lost theirs.
      if (!still && !input.unweighed && !issues.errors.some(({ producer }) =>
        producer === "model.mass" || producer === "model.material"))
        issues.tell("model.entity", "reference", ["physics"], `Missing physical mass for link ${link}`, link);
      entity.bodies.push({ link, parts, shapes, body: null });
      continue;
    }
    const combined = rows.length === 1 ? rows[0]! : combineMassProperties(rows);
    const body: IAutoMovieLinkBody = {
      link,
      parts,
      shapes,
      body: {
        mass: combined.mass,
        centerOfMass: preparePoint(inverse)(combined.centerOfMass),
        ...(restitution === null ? {} : { restitution }),
      },
      inertia: combined.inertia,
      principal: multiply(frame.rotation, combined.inertiaRotation),
    };
    entity.bodies.push(body);
  }
  return { sites, entity, statedRig };

  /** A slide is a polar vector. An angle about the same axis has the opposite parity. */
  function symmetry(
    { id, point, normal, contacts }: IModelMirror,
  ): IAutoMovieRigSymmetry {
    const inverse = rigid(local.get(root)!);
    const paired = new Set([...contacts.keys(), ...contacts.values()]);
    const tolerance = weldDistance(1);
    return {
      id,
      map: {
        type: "mirror",
        point: preparePoint(inverse)(point),
        normal: rotateVector(inverse.rotation, normal),
      },
      parts: Array.from(contacts).flatMap(([from, to]) => [
        { from, to },
        { from: to, to: from },
      ]),
      values: joints.flatMap(({ id: of, axes }) =>
        paired.has(of)
          ? []
          : axes.flatMap((one) => {
              const axis = rotateVector(frames.get(of)!.rotation, one.direction);
              const opposite = one.unit === "deg"
                ? Math.abs(dot(axis, normal))
                : length(cross(axis, normal));
              return opposite > tolerance
                ? []
                : [
                    {
                      coordinate: {
                        of,
                        ...(axes.length > 1 && { axis: one.channel }),
                      },
                      factor: -1,
                      offset: 0,
                    },
                  ];
            }),
      ),
    };
  }

  /** The link that carries an anchor: the joint of its part, or the root. */
  function carrier(at: IAutoMovieModelAnchor): string {
    const part: string | null = modelPartName(at.part);
    return (part === null ? undefined : owners.get(part)) ?? root;
  }

  /** What the model states itself, each site and each bend in the frame of its link. */
  function stateRig(
    { root: _root, sites: declared, ends, couplings, ...others }: IAutoMovieModelRig,
  ): IAutoMovieModelProducts.IStatedRig {
    const path: readonly string[] = ["rig", "sites"];
    const placed: IAutoMovieModelProducts.IStatedSite[] = [];
    const places: Map<string, IAutoMovieVector3> = new Map(
      affordances.map(({ id, frame }) => [id, frame.translation]),
    );
    const absent: Set<string> = new Set();
    const known: Set<string> = new Set();
    for (const [i, { at, optional, ...site }] of (declared ?? []).entries()) {
      if (known.has(site.id)) {
        issues.tell(
          "model.entity",
          "duplicate",
          [...path, i, "id"],
          "Two stated sites have this name.",
          site.id,
        );
        continue;
      }
      known.add(site.id);
      try {
        const link: string = carrier(at);
        const place: IAutoMovieTransform = layout.anchor(at);
        const frame: IAutoMovieTransform = compose(local.get(link)!, place);
        places.set(site.id, place.translation);
        placed.push({
          ...site,
          on: {
            type: "link",
            id: link,
            frame: { position: frame.translation, rotation: frame.rotation },
          },
        });
      } catch (error) {
        absent.add(site.id);
        if (optional && at.touch && error instanceof NoFloorContact) continue;
        issues.collect(error, "model.entity", [...path, i, "at"]);
      }
    }
    return {
      ...others,
      ...(couplings && { couplings: reflectCouplings() }),
      ...(declared && { sites: placed }),
      ...(ends && {
        ends: ends.flatMap((end, i) =>
          absent.has(end.site) ? [] : [stateEnd(end, i, places.get(end.site))],
        ),
      }),
    };
  }

  /** The directions of a swing or loop live in a contact frame known only after placement. */
  function reflectCouplings(): readonly IAutoMovieRigCoupling[] {
    if (!layout.images.couplings.size) return assembly.couplings;
    const known = new Map<string, IAutoMovieRigCoupling>();
    const touches = new Map(affordances.map((one) => [one.id, one.frame]));
    return assembly.couplings.flatMap((row): IAutoMovieRigCoupling[] => {
      const image = layout.images.couplings.get(row.id);
      const source = image && known.get(image.of);
      let value = row;
      if (
        image && source && (source.type === "loop" || source.type === "swing")
      ) {
        const frameAxis = (key: string): "x" | "z" => {
          const frame = frames.get(key) ?? touches.get(key);
          if (!frame)
            throw new RangeError(`Missing frame ${key} for reflected coupling ${row.id}`);
          return mirrorAxis(frame, image.mirror.normal);
        };
        try {
          if (source.type === "swing" && row.type === "swing") {
            const axis = frameAxis(source.ball);
            value = { ...row, from: { ...source.from, [axis]: 0 - source.from[axis] } };
          } else if (source.type === "loop" && row.type === "loop") {
            const axis = frameAxis(source.a);
            if (axis !== frameAxis(source.b))
              throw new RangeError("State the two loops separately where their ends reflect different axes.");
            value = { ...row, hold: mirrorHolds(source.hold, axis) };
          }
        } catch (error) {
          issues.collect(error, "model.entity", layout.path(row));
          return [];
        }
      }
      known.set(row.id, value);
      return [value];
    });
  }

  /**
   * An end with a fold as the way to which its joint gives in.
   *
   * A turn of the sign `s` about the axis `a` moves the site, which lies along `l` from the
   * joint, by `s * (a x l)`. The joint itself gives in to the other side.
   */
  function stateEnd(
    { bend, ...end }: IAutoMovieModelRig.IEnd,
    index: number,
    tip: IAutoMovieVector3 | undefined,
  ): IAutoMovieModelProducts.IStatedEnd {
    if (bend === undefined) return end;
    if (bend.type !== "fold") return { ...end, bend };
    const frame: IAutoMovieTransform | undefined = frames.get(bend.joint);
    const axis: IAutoMovieVector3 | undefined = joints.find(
      ({ id }) => id === bend.joint,
    )?.axes[0]?.direction;
    if (!frame || !axis) {
      issues.tell(
        "model.entity",
        "reference",
        ["rig", "ends", index, "bend", "joint"],
        "No joint of the model folds this end, so its rest values decide the bend.",
        bend.joint,
      );
      return end;
    }
    const from: IAutoMovieTransform | undefined = local.get(end.from);
    // A link or a site that is not there is told where the end finds its place.
    if (!from || !tip) return end;
    const across: IAutoMovieVector3 = cross(
      rotateVector(frame.rotation, axis),
      subtract(tip, frame.translation),
    );
    // A site on the axis itself does not move, so the fold shows no side.
    if (length(across) === 0) return end;
    return {
      ...end,
      bend: {
        type: "travel",
        joint: bend.joint,
        direction: rotateVector(
          from.rotation,
          normalize(scale(across, 0 - bend.direction)),
        ),
      },
    };
  }
}

function rigid(
  { translation, rotation }: IAutoMovieTransform,
): IAutoMovieRigidTransform {
  return { position: translation, rotation };
}
