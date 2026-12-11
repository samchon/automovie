import {
  AutoMovieEngineRigidTransform,
  AutoMovieEngineSoftBody,
  AutoMovieEngineSoftMaxParticles,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyDomain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";

/** Lower one model's published material to the performance solver's lattice. */
export function createHumanObjectTextile(
  prop: IAutoMovieMotionHumanProp,
  record: unknown,
  options: AutoMovieMotionHumanObject.ITextile,
): IAutoMovieMotionHumanProp {
  /** The published cloth properties used by the soft domain. */
  interface IPanel {
    kind: "cloth";
    panel: IAutoMovieTransform;
    width: number;
    length: number;
    arealMass: number;
    thickness: number;
    hoist: { from: IAutoMovieVector3; to: IAutoMovieVector3 } | null;
  }
  /** The published cord properties used by the soft domain. */
  interface ILine {
    kind: "cord";
    ends: readonly [IAutoMovieVector3, IAutoMovieVector3];
    linearMass: number;
    diameter: number;
  }

  const { columns, rows, staff }: AutoMovieMotionHumanObject.ITextile = options;
  const material: IPanel | ILine = textileRecord();
  const minimumColumns: number = material.kind === "cloth" ? 2 : 1;
  if (
    !Number.isInteger(columns) || columns < minimumColumns ||
    (material.kind === "cord" && columns !== 1) ||
    !Number.isInteger(rows) || rows < (material.kind === "cloth" ? 2 : 3) ||
    columns * rows > AutoMovieEngineSoftMaxParticles
  )
    throw refuse(prop.subject, "use a panel grid or a one-column cord within the Engine particle budget");
  const hoist: IPanel["hoist"] = material.kind === "cloth" ? material.hoist : null;
  if ((hoist === null) !== (staff === undefined) || staff === prop.subject || staff === "")
    throw refuse(prop.subject, "name one separate rigid staff for a flag, and omit it for a loose textile");
  if (prop.fixed || prop.motion !== undefined)
    throw refuse(prop.subject, "stage the textile through material anchors and grips");

  const pointAt: (u: number, v: number) => IAutoMovieVector3 = preparePattern();
  const totalMass: number = material.kind === "cloth"
    ? material.arealMass * material.width * material.length
    : material.linearMass * AutoMovieEngineVector3.distance(...material.ends);
  const anchors: IAutoMovieSoftAnchor[] = [...(options.anchors ?? [])];
  const rest: number[] = [];
  const mass: number[] = [];
  const columnShares: number[] = Array.from({ length: columns }, (_, column): number =>
    columns === 1 ? 1 : sampleShare(column, columns));
  const width: number = Math.max(1, columns - 1);
  const length: number = rows - 1;
  for (let row: number = 0; row < rows; ++row) {
    const rowShare: number = sampleShare(row, rows);
    const v: number = row / length;
    for (let column: number = 0; column < columns; ++column) {
      const point: IAutoMovieVector3 = pointAt(column / width, v);
      rest.push(point.x, point.y, point.z);
      mass.push(totalMass * rowShare * columnShares[column]!);
    }
  }
  if (hoist !== null && staff !== undefined) {
    const sew: (share: number) => IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(hoist.to, hoist.from);
    for (let column: number = 0; column < columns; ++column)
      anchors.push({
        id: `hoist-${column}`,
        particle: column,
        position: null,
        binding: {
          kind: "node",
          node: staff,
          offset: sew(column / width),
        },
      });
  }
  const soft: IAutoMovieSoftBodyDomain = {
    version: 1,
    id: prop.subject,
    units: "meter",
    lattice: { columns, rows },
    solver: options.solver,
    rest,
    mass,
    anchors,
    states: [],
    colliders: [...(options.colliders ?? [])],
    wind: null,
    selfCollision: true,
    contact: {
      thickness: (material.kind === "cloth" ? material.thickness : material.diameter) / 2,
      friction: options.friction,
    },
    tethers: material.kind === "cord" ? { distance: "geodesic", stretch: 1 } : null,
  };
  const admission: ReturnType<typeof AutoMovieEngineSoftBody.validateSoftBodyDomain> =
    AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain: soft });
  if (!admission.success)
    throw refuse(prop.subject, admission.errors.map((error) => `${error.path}: ${error.expected}`).join(". "));
  return {
    subject: prop.subject,
    frame: prop.frame,
    points: prop.points,
    ...(prop.affordances === undefined ? {} : { affordances: prop.affordances }),
    soft,
  };

  /** A sample's share of a uniformly loaded span under trapezoidal quadrature. */
  function sampleShare(index: number, count: number): number {
    return (index === 0 || index === count - 1 ? 0.5 : 1) / (count - 1);
  }

  /** Bind the cloth or cord's flat pattern to the placed world frame. */
  function preparePattern(): (u: number, v: number) => IAutoMovieVector3 {
    if (material.kind === "cord") {
      const world: (point: IAutoMovieVector3) => IAutoMovieVector3 =
        AutoMovieEngineRigidTransform.preparePoint(prop.frame);
      const along: (share: number) => IAutoMovieVector3 =
        AutoMovieEngineVector3.prepareLerp(world(material.ends[0]), world(material.ends[1]));
      return (_u, v): IAutoMovieVector3 => along(v);
    }
    const panel: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(prop.frame)({
      position: material.panel.translation,
      rotation: material.panel.rotation,
    });
    const point: (position: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(panel);
    const { width, length }: IPanel = material;
    return (u, v): IAutoMovieVector3 => point({ x: (u - 0.5) * width, y: 0, z: (v - 0.5) * length });
  }

  /** Admit the record by its published material kind. */
  function textileRecord(): IPanel | ILine {
    if (typeof record === "object" && record !== null && "kind" in record) {
      if (record.kind === "cloth") return record as IPanel;
      if (record.kind === "cord") return record as ILine;
    }
    throw refuse(prop.subject, "use a model with a published cloth or cord material record");
  }

  /** Report a textile declaration that cannot be lowered. */
  function refuse(subject: string, reason: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "textile",
      value: subject,
      reason,
      fix: "stage the textile with an admitted model, discretization and material boundary",
    });
  }
}
