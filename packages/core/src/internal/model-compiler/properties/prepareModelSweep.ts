import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelPose,
  IAutoMovieCompiledModelReader,
  IAutoMovieCompiledModelSweep,
  IAutoMovieJoint,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicsGjkTypes } from "../../../physics/collision/AutoMovieCorePhysicsGjkTypes";
import { ARTICULATION_KINDS } from "../../affordance-admission/ARTICULATION_KINDS";
import { affordanceTravelRange } from "../../affordance-admission/affordanceTravelRange";
import { articulationJoint } from "../../entity-preparation/articulationJoint";
import { preparePhysicalShapeGjkPair } from "../../physical-shape/gjk/preparePhysicalShapeGjkPair";
import { preparePhysicalShapeGjkSolid } from "../../physical-shape/gjk/preparePhysicalShapeGjkSolid";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { identity } from "../../rotation/quaternion/identity";
import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import { createModelError } from "../createModelError";

/** FCL's `t_err`: a step shorter than this share of the run ends in contact. */
const STEP: number = 1e-4;

/** The least change of a site's upward direction that tips it, as a cosine. */
const LEVEL: number = 1 - 1e-12;

/** A run's answer: its first contact, or `null` for a clear one. */
type Answer = IAutoMovieResult<
  IAutoMovieCompiledModelSweep.IBlock | null,
  IAutoMovieArchetypeError,
  null
>;

/**
 * Prepare the runs of one joint among the things that could stop it.
 *
 * Follows the conservative advancement of FCL `ae86ecde78`
 * (`conservative_advancement_func_matrix-inl.h`, `conservativeAdvancement`, and
 * `shape_conservative_advancement_traversal_node-inl.h`, `leafTesting`): the
 * joint moves on by the gap over the fastest any point of the part travels, so
 * no contact is stepped over, and it stops where that step is under FCL's
 * `t_err` of the run. The end of the run is read too. BSD 3-Clause,
 * Copyright (c) 2011-2014 Willow Garage, Inc., (c) 2014-2016 Open Source
 * Robotics Foundation.
 *
 * @param model The compiled model.
 * @param reader Its reader.
 * @param id The joint, which follows no other and which no other follows.
 */
export function prepareModelSweep(
  model: IAutoMovieCompiledModel,
  reader: IAutoMovieCompiledModelReader,
  id: string,
): IAutoMovieResult<
  (run: IAutoMovieCompiledModelSweep) => Answer,
  IAutoMovieArchetypeError,
  null
> {
  const refuse = (
    input: Omit<Parameters<typeof createModelError>[0], "kind" | "archetype">,
  ): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> => ({
    success: false,
    value: null,
    errors: [
      createModelError({
        kind: "articulation",
        archetype: model.archetype,
        ...input,
      }),
    ],
  });
  const own: IAutoMovieAffordance | undefined = model.affordances.find(
    (contact: IAutoMovieAffordance): boolean =>
      contact.id === id && ARTICULATION_KINDS.includes(contact.kind),
  );
  if (own === undefined)
    return refuse({
      axis: "joint",
      value: id,
      feasible: {
        kind: "alternatives",
        values: model.affordances
          .filter(({ kind }: IAutoMovieAffordance): boolean =>
            ARTICULATION_KINDS.includes(kind),
          )
          .map((contact: IAutoMovieAffordance): string => contact.id),
      },
      reason: `the model has no joint "${id}"`,
      fix: "name one of its joints",
    });
  const geared: IAutoMovieAffordance | undefined = model.affordances.find(
    (contact: IAutoMovieAffordance): boolean =>
      contact.follows !== undefined &&
      (contact.id === id || contact.follows.id === id),
  );
  if (geared !== undefined)
    return refuse({
      axis: "joint",
      value: id,
      reason: `"${geared.id}" follows "${geared.follows!.id}", so the two do not move as one solid`,
      fix: "name a joint that moves on its own",
    });

  const joint: IAutoMovieJoint = articulationJoint(own);
  const turns: boolean = joint.type !== "prismatic";
  // What rides the joint moves with it as one solid.
  const riding: Set<string> = new Set([id]);
  for (const carrier of riding)
    for (const contact of model.affordances)
      if (contact.rides === carrier) riding.add(contact.id);
  const carried: Set<string> = new Set(
    model.affordances
      .filter((contact: IAutoMovieAffordance): boolean => riding.has(contact.id))
      .flatMap(
        (contact: IAutoMovieAffordance): readonly string[] =>
          contact.parts ?? [],
      ),
  );

  return {
    success: true,
    value: ({
      from,
      to,
      state = {},
      obstacles,
      loads = [],
    }: IAutoMovieCompiledModelSweep): Answer => {
      const { minimum, maximum } = affordanceTravelRange(own);
      for (const value of [from, to])
        if (
          !Number.isFinite(value) ||
          (minimum !== null && value < minimum) ||
          (maximum !== null && value > maximum)
        )
          return refuse({
            axis: id,
            value,
            reason: `"${id}" runs from ${minimum ?? "any"} to ${maximum ?? "any"} and cannot reach ${value}`,
            fix: "run the joint within its travel",
          });
      const posed: IAutoMovieResult<
        IAutoMovieCompiledModelPose<string>,
        IAutoMovieArchetypeError,
        null
      > = reader.pose({ ...state, [id]: 0 });
      if (!posed.success) return posed;

      const { translation: point, rotation }: IAutoMovieAffordance["frame"] =
        posed.value.affordances.find(
          (contact: IAutoMovieAffordance): boolean => contact.id === id,
        )!.frame;
      const axis: IAutoMovieVector3 = rotateVector(
        rotation,
        joint.type === "revolute" ||
          joint.type === "continuous" ||
          joint.type === "prismatic"
          ? joint.axis
          : { x: 0, y: 1, z: 0 },
      );

      if (turns && from !== to)
        for (const { id: load, site } of loads) {
          const under: IAutoMovieAffordance | undefined =
            posed.value.affordances.find(
              (contact: IAutoMovieAffordance): boolean => contact.id === site,
            );
          if (under === undefined)
            return refuse({
              axis: "loads",
              value: site,
              reason: `the model has no site "${site}" for "${load}" to stand on`,
              fix: "name one of its sites",
            });
          const up: IAutoMovieVector3 = rotateVector(under.frame.rotation, {
            x: 0,
            y: 1,
            z: 0,
          });
          if (
            riding.has(site) &&
            !holds(under) &&
            Math.abs(dot(up, axis)) < LEVEL
          )
            return refuse({
              axis: id,
              value: load,
              reason: `"${load}" stands loose on "${site}", which "${id}" tips`,
              fix: "take it off first, or set it in a site that holds it",
            });
        }

      const solids: IAutoMoviePhysicalShape[] = posed.value
        .shapes()
        .filter(({ id: part }: IAutoMoviePhysicalShape): boolean =>
          carried.has(part),
        );
      const way: number = Math.sign(to - from);
      const turn: (degrees: number) => IAutoMovieQuaternion =
        prepareAxisAngle(axis);
      const place = (travel: number): IAutoMovieRigidTransform => {
        if (!turns)
          return { position: scale(axis, travel), rotation: identity() };
        const turned: IAutoMovieQuaternion = turn(travel);
        return {
          position: subtract(point, rotateVector(turned, point)),
          rotation: turned,
        };
      };
      let first: IAutoMovieCompiledModelSweep.IBlock | null = null;
      for (const solid of solids) {
        const speed: number = turns
          ? DEG2RAD * reach(solid, point, axis)
          : 1;
        for (const { id: obstacle, pose, shapes } of obstacles)
          for (const shape of shapes) {
            const read: AutoMovieCorePhysicsGjkTypes.PlacedPairBounds =
              preparePhysicalShapeGjkPair(solid, shape);
            let travel: number = from;
            let seed: IAutoMovieVector3 | undefined;
            for (;;) {
              const limit: number = first?.travel ?? to;
              if ((travel - limit) * way > 0) break;
              const gap: AutoMovieCorePhysicsGjkTypes.IBound = read(
                place(travel),
                pose,
                seed,
              );
              const step: number = gap.lower <= 0 ? 0 : gap.lower / speed;
              if (step === 0 || step <= STEP * Math.abs(to - from)) {
                // Of two that touch together, the earlier listed one is named.
                if (first === null || travel !== limit)
                  first = { travel, part: solid.id, obstacle, shape: shape.id };
                break;
              }
              if (travel === limit) break;
              seed = gap.axis;
              const next: number = travel + way * step;
              travel = (next - limit) * way > 0 ? limit : next;
            }
          }
      }
      return { success: true, value: first };
    },
  };
}

/** Whether a site keeps its load when it is tipped. */
function holds({ kind, retention }: IAutoMovieAffordance): boolean {
  return kind === "cavity"
    ? retention !== "open"
    : kind === "socket" || kind === "hook";
}

/** The farthest a solid's points stand from a line, metres. */
function reach(
  shape: IAutoMoviePhysicalShape,
  point: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): number {
  const { points, radius }: AutoMovieCorePhysicsGjkTypes.ISolid =
    preparePhysicalShapeGjkSolid(shape)({
      position: { x: 0, y: 0, z: 0 },
      rotation: identity(),
    });
  let most: number = 0;
  for (const corner of points)
    most = Math.max(most, length(cross(axis, subtract(corner, point))));
  return most + radius;
}
