import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryKinematicsOperations as Kinematics,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEntity,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionOccurrence,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsSoftBody } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { prepareCapsuleExchange } from "../movement/prepareCapsuleExchange";
import { prepareEntityDraw } from "../movement/prepareEntityDraw";
import type { IClothExchangeReader } from "./IClothExchangeReader";
import type { IClothExchangeRequest } from "./IClothExchangeRequest";

const DEFAULT_COLUMNS = 9;
const DEFAULT_ROWS = 11;
const FIXED_STEP_DURATION = 1 / 60;
/**
 * Prepare a cloth-capsule momentum exchange once: subdivide the textile panel,
 * extract the rigid capsule fixture, run the XPBD exchange simulation, and bind
 * both the rigid prop draw reader and soft-body surface geometry reader.
 */
export function prepareClothExchange(
  request: IClothExchangeRequest,
): IAutoMovieResult<IClothExchangeReader, IAutoMovieCompilerFinding, null> {
  const { textile, prop, end } = request;
  const clothSubject = request.subject ?? textile.model.id;
  const propSubject = prop.subject ?? prop.model.id;

  if (end <= 0) {
    return motionFailure(
      "motion.clothExchange",
      "timing",
      end,
      "a positive exchange duration in seconds",
      "The cloth exchange end time must be positive.",
      ["end"],
    );
  }

  const columns = textile.grid?.columns ?? DEFAULT_COLUMNS;
  const rows = textile.grid?.rows ?? DEFAULT_ROWS;
  if (
    !Number.isInteger(columns) ||
    columns < 2 ||
    !Number.isInteger(rows) ||
    rows < 2
  ) {
    return motionFailure(
      "motion.clothExchange",
      "parameter",
      columns,
      "grid dimensions of at least 2x2 particles",
      "The cloth exchange grid requires at least two columns and two rows.",
      ["textile", "grid"],
    );
  }

  const dims = textile.dimensions ?? textile.model.dimensions;
  const width = dims?.width;
  const length = dims?.length;
  const arealMass = dims?.arealMass;
  const panel = textile.model.parts.find(({ id }) => id === "panel")?.transform;
  if (panel === undefined || panel === null || width === undefined || length === undefined || arealMass === undefined ||
      width <= 0 || length <= 0 || arealMass <= 0) {
    return motionFailure(
      "motion.clothExchange",
      "affordance",
      clothSubject,
      "a cloth panel with positive width, length and areal mass",
      "The cloth exchange needs a measured cloth panel model.",
      ["textile", "model"],
    );
  }

  const tip = prop.model.parts.find((part) => part.id === "ornament");
  if (
    tip?.geometry.type !== "primitive" ||
    tip.geometry.shape.type !== "capsule" ||
    tip.transform === null ||
    tip.material === null
  ) {
    return motionFailure(
      "motion.clothExchange",
      "affordance",
      propSubject,
      "a rigid prop with a capsule ornament part",
      "The cloth exchange needs a rounded capsule fixture.",
      ["prop", "model"],
    );
  }

  const modelEntity: IAutoMovieEntity = Kinematics.entityFromModel(prop.model);
  const body = modelEntity.bodies[0];
  if (modelEntity.bodies.length !== 1 || body === undefined) {
    return motionFailure(
      "motion.clothExchange",
      "affordance",
      propSubject,
      "one rigid root body on the capsule fixture",
      "The capsule fixture requires a single rigid root body.",
      ["prop", "model"],
    );
  }

  const { height, radius } = tip.geometry.shape;
  const exchangeEntity: IAutoMovieEntity = {
    ...modelEntity,
    id: propSubject,
    bodies: [
      {
        ...body,
        shapes: [
          {
            id: tip.id,
            kind: "capsule",
            halfLength: height / 2,
            radius,
            material: tip.material,
            transform: {
              position: tip.transform.translation,
              rotation: tip.transform.rotation,
            },
          },
        ],
      },
    ],
  };

  const fabric: IAutoMovieRigidTransform = Rigid.prepareCompose(textile.placement)(
    {
      position: panel.translation,
      rotation: panel.rotation,
    },
  );
  const place = Rigid.preparePoint(fabric);
  const rest: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row < rows; ++row) {
    for (let column = 0; column < columns; ++column) {
      const u = column / (columns - 1);
      const v = row / (rows - 1);
      const point: IAutoMovieVector3 = place({
        x: (u - 0.5) * width,
        y: 0,
        z: (v - 0.5) * length,
      });
      rest.push(point.x, point.y, point.z);
      uvs.push(u, v);
      if (row === rows - 1 || column === columns - 1) continue;
      const a = row * columns + column;
      indices.push(a, a + columns, a + 1, a + 1, a + columns, a + columns + 1);
    }
  }

  const particleCount = rows * columns;
  const maxSteps = Math.ceil(end / FIXED_STEP_DURATION);
  const domain: IAutoMovieIndexedSoftCloth = {
    type: "indexed-cloth",
    version: 1,
    id: clothSubject,
    units: "meter",
    rest,
    indices,
    uvs,
    mass: new Array<number>(particleCount).fill(
      (width * length * arealMass) / particleCount,
    ),
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
    solver: {
      fixedStepDuration: FIXED_STEP_DURATION,
      maxSteps,
      iterations: SOLVER_ITERATIONS,
      referenceSpeed: REFERENCE_SPEED,
      gravity: { x: 0, y: -AutoMovieGeometryGravity.STANDARD, z: 0 },
      drag: DRAG,
      stretchCompliance: STRETCH_COMPLIANCE,
      dihedralCompliance: DIHEDRAL_COMPLIANCE,
    },
  };

  const pinIndices: readonly number[] =
    textile.pins === undefined || textile.pins === "corners"
      ? [0, columns - 1, columns * (rows - 1), columns * rows - 1]
      : textile.pins;
  const pins = pinIndices.map((particle) => ({
    particle,
    target: {
      type: "world" as const,
      transform: {
        position: {
          x: rest[particle * 3]!,
          y: rest[particle * 3 + 1]!,
          z: rest[particle * 3 + 2]!,
        },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  }));

  const occurrence: IAutoMovieMotionOccurrence = {
    root: clothSubject,
    path: ["clothExchange"],
    iterations: [],
  };
  const simulated = prepareCapsuleExchange(
    occurrence,
    {
      type: "rigid",
      end,
      bodies: [
        {
          shape: { type: "entity" },
          from: prop.placement,
          velocity: prop.velocity,
        },
      ],
      cloth: {
        domain,
        start: 0,
        pins,
      },
    },
    exchangeEntity,
  );
  if (!simulated.success) {
    return {
      success: false,
      value: null,
      errors: simulated.errors.map(
        (error): IAutoMovieCompilerFinding => ({
          domain: "compiler",
          producer: "motion.clothExchange",
          kind: error.kind,
          severity: error.severity,
          path: error.path,
          value: error.value,
          expected: error.expected,
          reason: error.reason,
          fix: error.fix,
          sources: error.sources,
          iterations: error.iterations,
          segments: error.segments,
        }),
      ),
    };
  }

  const struck = simulated.value.bodies[0];
  const fabricAt = simulated.value.cloth;
  if (!struck?.entity || !fabricAt) {
    return motionFailure(
      "motion.clothExchange",
      "service",
      clothSubject,
      "both rigid prop and soft cloth responses",
      "The capsule exchange did not retain both histories.",
    );
  }

  const propDraw = prepareEntityDraw(prop.model, {
    ...struck,
    entity: struck.entity,
  });
  if (!propDraw.success) {
    return {
      success: false,
      value: null,
      errors: propDraw.errors.map(
        (error): IAutoMovieCompilerFinding => ({
          domain: "compiler",
          producer: "motion.clothExchange",
          kind: error.kind,
          severity: error.severity,
          path: error.path,
          value: error.value,
          expected: error.expected,
          reason: error.reason,
          fix: error.fix,
          sources: [],
          iterations: [],
          segments: ["prop", error.path],
        }),
      ),
    };
  }

  const surface = AutoMoviePhysicsSoftBody.prepareSoftBodySurfaceGeometry(
    domain,
  );
  const interval = { start: 0, end };
  const reader: IClothExchangeReader = {
    interval,
    prop: propDraw.value,
    readCloth(filmSecond) {
      if (filmSecond >= 0 && filmSecond <= end) {
        const { positions, step } = fabricAt(filmSecond);
        return {
          success: true,
          value: {
            subject: clothSubject,
            status: "solved",
            surface: surface({ positions: [...positions], step }),
          },
        };
      }
      return motionFailure(
        "motion.clothExchange",
        "range",
        filmSecond,
        `a film second within [0, ${end}]`,
        "The requested cloth exchange sample lies outside the prepared interval.",
        ["filmSecond"],
      );
    },
  };

  return { success: true, value: reader };
}
const SOLVER_ITERATIONS = 6;
const REFERENCE_SPEED = 1.2;
const DRAG = 0.4;
const STRETCH_COMPLIANCE = 0.00001;

const DIHEDRAL_COMPLIANCE = 0.001;
