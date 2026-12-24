import { AutoMovieArchetypeTrousers } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
  IAutoMovieError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieMaterial,
  IAutoMovieModelProducts,
  IAutoMovieMotionPerformance,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionGarmentPose } from "@automovie/motions";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundBodies } from "./PlaygroundBodies";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/playground/package/playgroundTrousers.ts",
  line: 1,
  column: 1,
};

/**
 * Trousers declared to a performer's own measures, submitted to the compiler
 * through an `IAutoMovieDressing` layer and followed by `AutoMovieMotionGarmentPose`.
 *
 * @returns The cloth as a performance prop declaration, or every finding on the cut.
 */
export function playgroundTrousers(
  garment: IPlaygroundComposition.IGarment,
  performer: IPlaygroundComposition.IPerformer,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<IAutoMovieMotionPerformance.IProp, IAutoMovieError, null> {
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  try {
    const cut = playgroundTrousers.draft(performer.body, session);
    if (!cut.success) return cut;
    const dressing: IAutoMovieDressing = playgroundTrousers.dressing(garment, performer, performer.body, session);
    const frame: IAutoMovieRigidTransform = {
      position: { x: performer.x, y: performer.y ?? 0, z: performer.z },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(performer.yaw),
    };
    const prop: IAutoMovieMotionPerformance.IProp = {
      id: garment.subject,
      location: LOCATION,
      frame,
      points: {},
      soft: AutoMovieMotionGarmentPose.follow({
        wearer: performer.subject,
        cloth: {
          type: "layer",
          dressing,
          layer: garment.subject,
          // The waistband stays up by its fit and slides over the hips as they bend.
          band: { joint: "hips" },
          // The wearer's displayed body joins the floor here as the cloth follows it.
          colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
          selfCollision: true,
          solver: {
            // The implicit cloth is stable at any step, so it takes one for each of 60 frames.
            fixedStepDuration: 1 / 60,
            maxSteps: 3600,
            iterations: 10,
            referenceSpeed: 1,
            gravity: AutoMovieGeometryGravity.down(),
            drag: 0,
          },
        },
      }),
    };
    return {
      success: true,
      value: prop,
      ...(cut.warnings === undefined ? {} : { warnings: cut.warnings }),
    };
  } finally {
    if (owned) session.close();
  }
}

export namespace playgroundTrousers {
  /**
   * The cotton trouser twill of Mahnić Naglić, Petrak and Tomljenović, "Analysis
   * of Woven Fabric Mechanical Properties in the Context of Sustainable Clothing
   * Development Process", Polymers 17(15) 2013, 2025, doi 10.3390/polym17152013:
   * density and thickness of table 1, and of table 4 the stiffnesses whose
   * simulated trousers came closest to the sewn ones. Bending is the mean of
   * warp and weft as table 2 measured it, 0.356 and 0.093 cN cm. The conversions
   * beneath it and in table 4 are ten times smaller than that measurement, and a
   * cloth of this weight would hang over a finger's width like a veil with them.
   * The study gives no damping. The indexed XPBD edge and
   * dihedral compliances invert the mean warp/weft extensional stiffness and
   * Grinspun equilateral-mesh hinge stiffness (`2 sqrt(3) * bending`).
   */
  export const FABRIC: IAutoMovieGarmentFabric = {
    id: "cotton-elastane-twill",
    density: 0.22658,
    thickness: 0.00052,
    warp: 691.472,
    weft: 425.985,
    shear: 89.21,
    bending: 2.245e-5,
    damping: 0,
    indexed: {
      stretchCompliance: 2 / (691.472 + 425.985),
      dihedralCompliance: 1 / (2 * Math.sqrt(3) * 2.245e-5),
    },
  };

  /**
   * The largest strain the same study measured on the worn trousers in a squat,
   * across the back of the hips.
   */
  export const STRETCH: number = 0.126;

  /** From the skin to the middle of the cloth, metres. */
  export const CLEARANCE: number = 0.001;

  /** Depth of the waistband, metres. */
  export const BAND: number = 0.035;

  /** The drawn cloth. */
  export const MATERIAL: IAutoMovieMaterial = {
    id: "indigo",
    name: null,
    baseColor: { r: 0.05, g: 0.1, b: 0.24, a: 1, hex: null },
    roughness: 0.8,
    metallic: 0,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    doubleSided: true,
  };

  /** Declare the trousers pattern to a body's tape measures. */
  export function declare(
    body: string,
    id: string = "trousers",
    compiler?: AutoMovieCompiler,
  ): IAutoMovieGarmentDeclaration {
    const tape = measure(body, compiler);
    const quarters = (value: number): AutoMovieArchetypeTrousers.IQuarters =>
      ({ frontLeft: value, frontRight: value, backLeft: value, backRight: value });
    // FreeSewing's titan puts the fork `crotchDrop` of 2 % deeper than the
    // upper leg, measured down from the waist: `points.fork.y =
    // points.upperLegY.y * (1 + options.crotchDrop)` (`back.mjs` and
    // `front.mjs`, `designs/titan`, `8a8de5a271`). Its `waistToUpperLeg` runs to
    // where the upper leg's girth is taken, which is the gluteal furrow here.
    const fork = tape.waistHeight - (tape.waistHeight - tape.glutealFurrow) * 1.02;
    const rise = tape.waistHeight - fork;
    const leg: AutoMovieArchetypeTrousers.ILeg = {
      thigh: tape.thigh, ease: 0.04, knee: fork - tape.kneeHeight, kneeGirth: tape.knee,
      hem: 0.4, passage: tape.heel, inseam: tape.inseam,
    };
    return {
      ...AutoMovieArchetypeTrousers.draft(LOCATION, {
        density: FABRIC.density,
        waist: quarters(tape.waist / 4),
        // A quarter circle wider by the clearance.
        waistEase: quarters(Math.PI / 2 * CLEARANCE),
        seat: quarters(tape.hip / 4), seatEase: quarters(0.01),
        crotch: { front: tape.crotchFront, back: tape.crotchBack },
        crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
        rise, depth: tape.waistToSeat, band: BAND,
        left: leg, right: leg, levels: [], darts: [], pockets: { front: true, back: true },
        allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
        segments: 8, spacing: 0.03,
      }),
      id,
    };
  }

  /** Declare the dressing that places the trousers on their wearer at waist height. */
  export function dressing(
    garment: IPlaygroundComposition.IGarment,
    performer: Pick<IPlaygroundComposition.IPerformer, "subject" | "body">,
    cutForBody: string = performer.body,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieDressing {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      return {
        type: "dressing",
        id: garment.subject,
        location: LOCATION,
        wearer: PlaygroundBodies.source(performer.body, performer.subject),
        layers: [{
          id: garment.subject,
          location: LOCATION,
          garment: declare(cutForBody, `${garment.subject}.cut`, session),
          at: { x: 0, y: measure(performer.body, session).waistHeight, z: 0 },
          fabric: FABRIC,
          clearance: CLEARANCE,
          stretch: STRETCH,
        }],
      };
    } finally {
      if (owned) session.close();
    }
  }

  /** Cut the trousers to a body's tape measures through the compiler SDK. */
  export function draft(
    body: string,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<IAutoMovieGarmentCut, IAutoMovieError, null> {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      return session.model.product(declare(body, "trousers", session), { type: "cut" });
    } finally {
      if (owned) session.close();
    }
  }
}

/**
 * Read a body's standing trouser block measurements in metres through the
 * compiler model service.
 */
function measure(
  body: string,
  compiler?: AutoMovieCompiler,
): IAutoMovieModelProducts.ITailorMeasurements {
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  try {
    const result = session.model.product(PlaygroundBodies.source(body, body), {
      type: "tailorMeasurements",
    });
    if (!result.success)
      throw new Error(result.errors.map((error) => error.reason).join("\n"));
    return result.value;
  } finally {
    if (owned) session.close();
  }
}
