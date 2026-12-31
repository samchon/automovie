import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IPasses } from "../leg-solving/IPasses";
import { bodiesOfPose } from "./bodiesOfPose";

/**
 * Number the bodies of a question about one pose among themselves, as they follow each other.
 *
 * So neither a body that it does not read nor the place of one in the staging changes the question,
 * and its solids are those of its own bodies. A question that reads every body stays the same object.
 *
 * @param prepare Gives the solids of some rigs behind each other.
 */
export function numberBodies(
  props: IProps,
  prepare: (
    rigs: readonly IAutoMovieResolvedRig[],
  ) => Pick<AutoMovieKinematicsClearanceMeasuring.IPrepared, "bodies" | "first">,
): INumbered {
  const { staging } = props;
  const bodies: readonly number[] = bodiesOfPose(props, staging.statements);
  const solid: readonly number[] = bodies.filter(
    (body) => (props.solids?.first[body] ?? -1) !== -1,
  );
  // The links of all bodies of a movement stand in one list, also of those that no pair names.
  const isOwn: boolean = props.solids === null || props.solids.bodies.links.length ===
    solid.reduce((sum, body) => sum + staging.bodies[body]!.rig.links.length, 0);
  if (isOwn && bodies.length === staging.bodies.length)
    return { props, widen: (solved) => solved, locate: (finding) => finding };
  const numbers: Int32Array = new Int32Array(staging.bodies.length).fill(-1);
  bodies.forEach((body, index) => {
    numbers[body] = index;
  });

  // The world is no body and keeps its negative number.
  const list = (values: Int32Array): Int32Array => values.map(
    (body) => (body < 0 ? body : numbers[body]!),
  );
  const poseIn = (pose: IAutoMovieResolvedPose): IAutoMovieResolvedPose => ({
    bodies: pose.bodies.flatMap((one) => (numbers[one.body]! < 0
      ? []
      : [{ ...one, body: numbers[one.body]! }])),
  });
  const frameIn = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame => {
    if (frame.type === "derived")
      return { ...frame, of: frame.of.map(frameIn), bodies: list(frame.bodies) };
    return frame.body < 0 ? frame : { ...frame, body: numbers[frame.body]! };
  };
  const use = <Use extends { readonly body: number }>(one: Use): Use => ({
    ...one,
    body: numbers[one.body]!,
  });
  return {
    props: {
      ...props,
      staging: {
        ...staging,
        bodies: bodies.map((body) => staging.bodies[body]!),
        statements: staging.statements.map((one) => ({
          ...one,
          frames: one.frames.map(frameIn),
          bodies: list(one.bodies),
          coordinates: one.coordinates.map(use),
          sets: one.sets.map((set) => ({ ...set, parts: set.parts.map(use) })),
        })),
      },
      part: { ...props.part, unknowns: props.part.unknowns.map(use) },
      near: poseIn(props.near),
      guess: props.guess === null ? null : poseIn(props.guess),
      ...(props.former === undefined ? {} : { former: poseIn(props.former) }),
      kept: props.kept.map((one) => ({ ...one, pose: poseIn(one.pose) })),
      bases: props.bases === null ? null : poseIn(props.bases),
      masses: props.masses.map((mass) => ({ ...mass, bodies: list(mass.bodies) })),
      solids: props.solids === null ? null : solidsIn(props.solids),
      ...(props.tracks === undefined ? {} : {
        tracks: props.tracks.map((one) => ({ ...one, frame: frameIn(one.frame) as typeof one.frame })),
      }),
      ...(props.stays === undefined ? {} : { stays: props.stays.map(use) }),
      ...(props.passing === undefined ? {} : { passing: list(props.passing) }),
      ...(props.reach === null ? {} : {
        reach: {
          ...props.reach,
          from: poseIn(props.reach.from),
          ...(props.reach.other === undefined ? {} : {
            other: { ...props.reach.other, from: poseIn(props.reach.other.from) },
          }),
        },
      }),
    },
    widen: (solved) => ({
      ...solved,
      pose: { bodies: solved.pose.bodies.map((one) => ({ ...one, body: bodies[one.body]! })) },
    }),
    locate: (finding) => {
      const [list, body, ...rest] = finding.segments;
      return list === "bodies" && typeof body === "number"
        ? { ...finding, segments: [list, bodies[body]!, ...rest] }
        : finding;
    },
  };

  /** The solids of the bodies that a pair names, and the pairs in the numbers of these links. */
  function solidsIn(
    solids: NonNullable<IProps["solids"]>,
  ): NonNullable<IProps["solids"]> {
    const prepared = prepare(solid.map((body) => staging.bodies[body]!.rig));
    const first: Int32Array = new Int32Array(bodies.length).fill(-1);
    solid.forEach((body, index) => {
      first[numbers[body]!] = prepared.first[index]!;
    });
    const linkIn = (link: number): number => {
      let body: number = solid[0]!;
      for (const one of solid) if (solids.first[one]! <= link) body = one;
      return first[numbers[body]!]! + link - solids.first[body]!;
    };
    return {
      ...solids,
      bodies: prepared.bodies,
      first,
      pairs: solids.pairs.map((one) => ({
        ...one,
        pair: { ...one.pair, a: linkIn(one.pair.a), b: linkIn(one.pair.b) },
      })),
    };
  }
}

type IProps = AutoMovieKinematicsPoseSolve.IProps;

/** A question whose bodies are numbered among themselves. */
interface INumbered {
  readonly props: IProps;

  /** Write the pose of an answer with the numbers of the staging. */
  readonly widen: (
    solved: AutoMovieKinematicsPoseSolve.ISolved,
  ) => AutoMovieKinematicsPoseSolve.ISolved;

  /** Lead a finding on a body of the question to that body in the staging. */
  readonly locate: (finding: IPasses.IFinding) => IPasses.IFinding;
}
