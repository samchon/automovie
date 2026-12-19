import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSoftCord,
  IAutoMovieResult,
  IAutoMovieSoftBodyDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findHumanProp } from "../action-placement/findHumanProp";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { createHumanCordRestParticles } from "./createHumanCordRestParticles";

/**
 * Compile a cord declaration into the one-wide particle lattice the soft solver
 * takes, hung on the span its owner's model declares.
 *
 * The cord has `links + 1` particles of equal mass, the span's radius as its
 * contact thickness, and its two end particles held on the span's ends in the
 * owner's frame. Its rest hangs slack from those ends where the owner is
 * staged; the span it returns carries the model's rest length, so the solve
 * lays it again from the owner as first displayed and follows the ends.
 *
 * @param state The performance, whose props hold the owner.
 * @param subject The cord's subject.
 * @param cord The declaration.
 * @returns The lattice domain and the span it follows, or the finding that the
 *   owner, its span or the span's rest length is missing.
 */
export function compileHumanSoftCord(
  state: Pick<IHumanPerformanceState, "props" | "index">,
  subject: string,
  cord: IAutoMovieMotionHumanSoftCord,
): IAutoMovieResult<
  {
    domain: IAutoMovieSoftBodyDomain;
    span: IAutoMovieMotionHumanProp.ISoftSpan;
  },
  IAutoMovieMotionError,
  null
> {
  const owner: IAutoMovieMotionHumanProp | undefined = findHumanProp(
    state,
    cord.owner,
  )?.prop;
  if (owner === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop.soft.owner",
      value: cord.owner,
      feasible: {
        kind: "alternatives",
        values: state.props.map(({ prop }) => prop.subject),
      },
      reason: `no staged prop ${cord.owner} declares the span cord ${subject} hangs on`,
      fix: "stage the prop whose model declares the span in the same performance",
    });
  const declared: IAutoMovieMotionHumanObject.ISpan | undefined =
    owner.model?.spans?.find(({ id }) => id === cord.span);
  const ends: ReturnType<IAutoMovieMotionHumanObject.SpanReader> | undefined =
    owner.model?.span?.(cord.span);
  if (declared === undefined || declared.length === null || ends?.success !== true)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop.soft.span",
      value: cord.span,
      feasible: {
        kind: "alternatives",
        values: (owner.model?.spans ?? [])
          .filter(({ length }) => length !== null)
          .map(({ id }) => id),
      },
      reason: `prop ${cord.owner} declares no span ${cord.span} with a rest length and ends to hang a cord on`,
      fix: "name a span of the owner's model that has a rest length",
    });
  const particles: number = cord.links + 1;
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.preparePoint(owner.frame);
  const rest: ReturnType<typeof createHumanCordRestParticles> =
    createHumanCordRestParticles(
      cord.span,
      { from: place(ends.value.from), to: place(ends.value.to) },
      declared.length,
      cord.links,
      cord.solver.gravity,
    );
  if (!rest.success) return rest;
  const held = (
    end: "from" | "to",
    particle: number,
  ): IAutoMovieSoftBodyDomain["anchors"][number] => ({
    id: `${cord.span}.${end}`,
    particle,
    position: null,
    binding: { kind: "node", node: cord.owner, offset: ends.value[end] },
  });
  return {
    success: true,
    value: {
      domain: {
        version: 1,
        id: subject,
        units: "meter",
        lattice: { columns: 1, rows: particles },
        solver: cord.solver,
        rest: rest.value,
        mass: Array.from({ length: particles }, (): number => cord.mass / particles),
        anchors: [held("from", 0), held("to", cord.links)],
        states: [],
        colliders: [...(cord.colliders ?? [])],
        wind: null,
        selfCollision: cord.selfCollision ?? false,
        contact: { thickness: declared.radius, friction: cord.friction },
      },
      span: { owner: cord.owner, id: cord.span, length: declared.length },
    },
  };
}
