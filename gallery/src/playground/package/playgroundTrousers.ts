import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import { AutoMovieCoreGarmentCompiler, AutoMovieCoreGarmentWearer } from "@automovie/core";
import { AutoMovieArchetypeTrousers } from "@automovie/archetypes";

import {
  AutoMovieHumanBodyAnatomy,
  AutoMovieHumanTrunkLandmarks,
} from "@automovie/human";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFabric,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionHumanProp,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionGarmentPose } from "@automovie/motions";

import { PLAYGROUND_BODIES } from "../data/PLAYGROUND_BODIES";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundBodies } from "./PlaygroundBodies";

/**
 * Trousers cut to a performer's own measures, worn at rest on the performer's
 * body and then following it.
 *
 * @returns The cloth as a prop, or every finding on the cut or the fitting.
 */
export function playgroundTrousers(
  garment: IPlaygroundComposition.IGarment,
  performer: IPlaygroundComposition.IPerformer,
): IAutoMovieResult<IAutoMovieMotionHumanProp, IAutoMovieError, null> {
  const cut = playgroundTrousers.draft(performer.body);
  if (!cut.success) return cut;
  const { canonical } = PlaygroundBodies.get(performer.body);
  const wearer = AutoMovieCoreGarmentWearer.body(canonical);
  if (!wearer.success) return wearer;

  const hips = canonical.profile.segments.find(({ bone }) => bone === "hips")!.neutral;
  const at = { ...hips.position, y: measure(performer.body).waistHeight };
  const fit = AutoMovieCoreGarmentCompiler.wear(cut.value, {
    wearer: wearer.value, at,
    fabric: playgroundTrousers.FABRIC,
    clearance: playgroundTrousers.CLEARANCE,
    stretch: playgroundTrousers.STRETCH,
  });
  if (!fit.success) return fit;

  const { positions } = fit.value;
  const { indices, masses, particles } = cut.value.topology!;
  const frame: IAutoMovieRigidTransform = {
    position: { x: performer.x, y: performer.y ?? 0, z: performer.z },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(performer.yaw),
  };
  const place = AutoMovieGeometryRigidTransform.preparePoint(frame);
  const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(hips);
  const rest: number[] = [];
  const anchors: IAutoMovieIndexedSoftCloth["anchors"] = [];
  for (let particle = 0; particle < masses.length; ++particle) {
    const point = {
      x: positions[3 * particle]!, y: positions[3 * particle + 1]!, z: positions[3 * particle + 2]!,
    };
    const { x, y, z } = place(point);
    rest.push(x, y, z);
    if (point.y < at.y - playgroundTrousers.BAND) continue;
    anchors.push({
      id: `waist.${particle}`, particle, position: null,
      binding: { kind: "actor-bone", actor: performer.subject, bone: "hips", offset: local(point) },
    });
  }
  const { warp, weft, bending, thickness } = playgroundTrousers.FABRIC;
  const cloth: IAutoMovieIndexedSoftCloth = {
    type: "indexed-cloth", version: 1, id: garment.subject, units: "meter",
    rest, mass: [...masses], indices: indices.map((i) => particles[i]!),
    anchors, states: [],
    // The wearer's displayed body joins the floor here as the cloth follows it.
    colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
    wind: null, selfCollision: true, contact: { thickness: thickness / 2, friction: 0 },
    solver: {
      fixedStepDuration: 1 / 120, maxSteps: 7200, iterations: 10, referenceSpeed: 1,
      gravity: AutoMovieGeometryGravity.down(), drag: 0,
      // Van Gelder, "Approximate simulation of elastic membranes by
      // triangulated spring meshes", J. Graph. Tools 3(2), 1998, for
      // equilateral faces: k = E h · Σ area / length².
      stretchCompliance: 2 / (Math.sqrt(3) * (warp + weft) / 2),
      // Grinspun et al., "Discrete Shells", SCA 2003, for equilateral faces:
      // k = B · 3 length² / (area of both faces).
      dihedralCompliance: 1 / (2 * Math.sqrt(3) * bending),
    },
  };
  return {
    success: true,
    value: {
      subject: garment.subject, frame, points: {}, soft: cloth,
      movement: AutoMovieMotionGarmentPose.follow({ cloth, wearer: performer.subject }),
    },
  };
}

export namespace playgroundTrousers {
  /**
   * The cotton trouser twill of Mahnić Naglić, Petrak and Tomljenović, "Analysis
   * of Woven Fabric Mechanical Properties in the Context of Sustainable Clothing
   * Development Process", Polymers 17(15) 2013, 2025, doi 10.3390/polym17152013:
   * density and thickness of table 1, and of table 4 the stiffnesses whose
   * simulated trousers came closest to the sewn ones. Bending is the mean of
   * warp and weft. The study gives no damping.
   */
  export const FABRIC: IAutoMovieGarmentFabric = {
    id: "cotton-elastane-twill",
    density: 0.22658,
    thickness: 0.00052,
    warp: 691.472,
    weft: 425.985,
    shear: 89.21,
    bending: 3.6145e-6,
    damping: 0,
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
  export const FINISH: NonNullable<IAutoMovieRenderSoftPropFrame["finish"]> = {
    id: "indigo",
    baseColor: { r: 0.05, g: 0.1, b: 0.24, a: 1, hex: null },
    roughness: 0.8,
    metallic: 0,
  };

  /** Cut the trousers to a body's tape measures, without wearing them. */
  export function draft(
    body: string,
  ): IAutoMovieResult<IAutoMovieGarmentCut, IAutoMovieArchetypeError, null> {
    const tape = measure(body);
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
    return AutoMovieArchetypeTrousers.draft({
      density: FABRIC.density,
      waist: quarters(tape.waist / 4),
      // A quarter circle wider by the clearance.
      waistEase: quarters(Math.PI / 2 * CLEARANCE),
      seat: quarters(tape.hip / 4), seatEase: quarters(0.01),
      crotch: { front: tape.crotchFront, back: tape.crotchBack },
      crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
      rise, depth: tape.waistToSeat, band: BAND,
      left: leg, right: leg, levels: [], darts: [],
      allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
      segments: 8, spacing: 0.03,
    });
  }
}

/**
 * A body's tape measures in metres, taken where FreeSewing's trouser block takes
 * them: `markdown/org/docs/measurements` of freesewing/freesewing `8a8de5a271`.
 */
function measure(body: string) {
  const { parameters } = PLAYGROUND_BODIES[body]!;
  const tape = AutoMovieHumanBodyAnatomy.resolve(parameters);
  const { left, right } = parameters.extremities!.feet!;
  // The inseam ends at the ankle.
  const crotch = tape.inseam + (left.ankleHeight + right.ankleHeight) / 2;
  const height = (share: number): number =>
    AutoMovieHumanTrunkLandmarks.at(crotch, tape.cervicaleHeight, share);
  // `crossseam` runs from the natural waist, ANSUR II's crotch length from the
  // navel below it.
  const above = tape.waistHeight - height(AutoMovieHumanTrunkLandmarks.OMPHALION);
  return {
    waist: tape.waistCircumference / 1000,
    waistHeight: tape.waistHeight / 1000,
    hip: tape.hipCircumference / 1000,
    // `waisttoseat`, down to where the buttocks stand out furthest.
    waistToSeat: (tape.waistHeight - height(AutoMovieHumanTrunkLandmarks.BUTTOCK)) / 1000,
    crotchFront: (tape.crotchLength - tape.posteriorCrotchLength + above) / 1000,
    crotchBack: (tape.posteriorCrotchLength + above) / 1000,
    glutealFurrow: tape.glutealFurrowHeight / 1000,
    inseam: tape.inseam / 1000,
    thigh: tape.thighCircumference / 1000,
    knee: tape.kneeCircumference / 1000,
    kneeHeight: tape.midpatellaHeight / 1000,
    heel: tape.heelAnkleCircumference / 1000,
  };
}
