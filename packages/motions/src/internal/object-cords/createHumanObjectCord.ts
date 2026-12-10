import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineSoftBody,
  AutoMovieEngineSoftMaxParticles,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieConstraintViolation,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieSoftBodyDomain,
  IAutoMovieConstraintValidation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { createHumanCordRestParticles } from "./createHumanCordRestParticles";

/** Build a world-space soft-body cord from a model span and tether its particles along the declared length. */
export function createHumanObjectCord(
  model: IAutoMovieMotionHumanObject.ISpanModel,
  id: string,
  props: IAutoMovieMotionHumanObject.ICord,
): IAutoMovieMotionHumanProp {
  const declaration:
    | IAutoMovieMotionHumanObject.ISpanModel["spans"][number]
    | undefined = model.spans.find(
    (span: IAutoMovieMotionHumanObject.ISpanModel["spans"][number]): boolean =>
      span.id === id,
  );
  if (
    declaration === undefined ||
    declaration.length === null ||
    declaration.length <= 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "span",
      value: id,
      reason: `the span "${id}" has no positive declared rest length`,
      fix: "name a span with a positive rest length",
    });
  if (props.links < 2 || props.links >= AutoMovieEngineSoftMaxParticles)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "links",
      value: props.links,
      feasible: {
        kind: "range",
        minimum: 2,
        maximum: AutoMovieEngineSoftMaxParticles - 1,
        unit: "links",
        whole: true,
      },
      reason: "the cord needs at least two links and one particle per joint",
      fix: "choose a link count within the engine's particle budget",
    });
  if (props.subject === props.owner.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "subject",
      value: props.subject,
      reason:
        "the cord and the prop that carries its endpoints need distinct subjects",
      fix: "give the cord its own subject id",
    });

  const ends: IAutoMovieMotionHumanObject.ISpanEnds = model.span(id);
  const frame: IAutoMovieRigidTransform =
    props.owner.motion?.(0) ?? props.owner.frame;
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, ends.from),
  );
  const to: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, ends.to),
  );
  const length: number = declaration.length;
  const leftLinks: number = Math.floor(props.links / 2);
  const rightLinks: number = props.links - leftLinks;
  const leftMass: number = props.mass / 2 / leftLinks;
  const rightMass: number = props.mass / 2 / rightLinks;
  const rest: number[] = createHumanCordRestParticles(
    id,
    { from, to },
    length,
    props.links,
    props.solver.gravity,
  );
  const mass: number[] = [];
  for (let particle: number = 0; particle <= props.links; ++particle) {
    const preceding: number =
      particle === 0 ? 0 : particle <= leftLinks ? leftMass : rightMass;
    const following: number =
      particle === props.links
        ? 0
        : particle < leftLinks
          ? leftMass
          : rightMass;
    mass.push(preceding / 2 + following / 2);
  }

  const domain: IAutoMovieSoftBodyDomain = {
    version: 1,
    id: props.subject,
    units: "meter",
    lattice: { columns: 1, rows: props.links + 1 },
    solver: props.solver,
    rest,
    mass,
    anchors: [
      {
        id: "from",
        particle: 0,
        position: null,
        binding: { kind: "node", node: props.owner.subject, offset: ends.from },
      },
      {
        id: "to",
        particle: props.links,
        position: null,
        binding: { kind: "node", node: props.owner.subject, offset: ends.to },
      },
    ],
    states: [],
    colliders: [...(props.colliders ?? [])],
    wind: null,
    selfCollision: props.selfCollision ?? false,
    contact: { thickness: declaration.radius, friction: props.friction },
    // The span's declared length is the cord's length, so no particle may be
    // farther from what holds it than the cord runs between them: the model's
    // two attachments, or a hand's grip on an interior particle while it
    // holds. Without the tethers a heavy cord at few sweeps sags past its
    // length near what holds it.
    tethers: { distance: "geodesic", stretch: 1 },
  };
  const validation: IAutoMovieConstraintValidation =
    AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain });
  if (!validation.success)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "cord",
      value: props.subject,
      reason: validation.violations
        .map(
          (violation: IAutoMovieConstraintViolation): string =>
            `${violation.path}: ${violation.expected}`,
        )
        .join(". "),
      fix: "adjust the cord settings to meet the soft-body domain requirements",
    });
  return {
    subject: props.subject,
    frame,
    points: {},
    soft: domain,
    softSpan: { owner: props.owner.subject, id, length },
  };
}
