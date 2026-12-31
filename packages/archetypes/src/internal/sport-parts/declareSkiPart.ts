import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeSki } from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { MEASURE } from "../authored-measures/MEASURE";
import { bandMiddle } from "../authored-measures/bandMiddle";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntil } from "../rig-ties/shutUntil";
import { SKI_BANDS } from "../sport-implements/SKI_BANDS";
import { SKI_LENGTHS } from "../sport-implements/SKI_LENGTHS";
import { SKI_REFERENCE } from "../sport-implements/SKI_REFERENCE";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

type Measure = IStandingBodies.Measure;
type Section = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>[];

/**
 * An alpine ski lying on the snow along `Z` with its tip toward `-Z`, cambered under the
 * stance, with a toe binding and a hinged heel piece coupled to `bindingRelease`.
 */
export function declareSkiPart(
  input: AutoMovieArchetypeSki.IPartParams = {},
): IAutoMoviePartAssembly {
  const listed = SKI_LENGTHS[input.size ?? "175cm"];
  const {
    length = listed.length!,
    thickness = bandMiddle(SKI_BANDS.thickness),
    tip,
    waist,
    tail,
    stance,
    tipLength,
    tipRise,
    tailLength,
    tailRise,
    endWidth,
    endThickness,
    camber,
    contact,
    soleLength,
    bindingLength,
    bindingWidth,
    bindingHeight,
    heelLift,
    linearMass,
    massKg = MEASURE.times(length, linearMass),
  } = { ...SKI_REFERENCE, ...input };
  const colors = { ...SPORT_COLORS.ski, ...input.colors };

  const half: Measure = MEASURE.times(0.5, length);
  const front: Measure = MEASURE.plus(MEASURE.times(-1, half), tipLength);
  const rear: Measure = MEASURE.less(half, tailLength);
  const section = (
    z: Measure,
    w: Measure,
    y: Measure,
    deep: Measure,
  ): Section => {
    const l: Measure = MEASURE.times(-0.5, w);
    const r: Measure = MEASURE.times(0.5, w);
    const top: Measure = MEASURE.plus(y, deep);
    return [
      { x: l, y, z },
      { x: r, y, z },
      { x: r, y: top, z },
      { x: l, y: top, z },
    ];
  };
  const halfway = (end: Measure, w: Measure): Section =>
    section(
      MEASURE.times(0.5, MEASURE.plus(end, stance)),
      MEASURE.plus(MEASURE.times(0.75, waist), MEASURE.times(0.25, w)),
      MEASURE.times(0.75, camber),
      MEASURE.times(0.5, MEASURE.plus(thickness, endThickness)),
    );

  const deckTop: Measure = MEASURE.plus(camber, thickness);
  const halfBindSpan: Measure = MEASURE.times(0.5, MEASURE.plus(soleLength, bindingLength));
  const toeZ: Measure = MEASURE.less(stance, halfBindSpan);
  const heelZ: Measure = MEASURE.plus(stance, halfBindSpan);
  const halfBindH: Measure = MEASURE.times(0.5, bindingHeight);

  return declareStandingBodies({
    base: "ski",
    bodies: {
      ski: {
        solids: {
          ski: {
            material: "composite",
            color: colors.ski,
            weight: { type: "allocated" },
            shape: {
              type: "loft",
              outer: [
                section(MEASURE.times(-1, half), endWidth, tipRise, endThickness),
                section(front, tip, 0, endThickness),
                halfway(front, tip),
                section(stance, waist, camber, thickness),
                halfway(rear, tail),
                section(rear, tail, 0, endThickness),
                section(half, endWidth, tailRise, endThickness),
              ],
            },
          },
          toePiece: {
            material: "plastic",
            color: colors.binding,
            weight: { type: "allocated" },
            shape: {
              type: "box",
              width: bindingWidth,
              height: bindingHeight,
              depth: bindingLength,
            },
            at: [0, MEASURE.plus(deckTop, halfBindH), toeZ],
            drawing: dressOf(SPORT_DRESSES.ski, "toe-piece"),
          },
        },
        sites: {
          stance: {
            at: [0, deckTop, stance],
            surface: { type: "rectangle", width: waist, depth: soleLength },
          },
          rest: {
            at: [0, camber, stance],
            surface: { type: "rectangle", width: waist, depth: contact },
          },
          leftEdge: {
            at: [MEASURE.times(-0.5, waist), camber, stance],
            turn: SITE_FRAMES.OUT_POS_Y_ALONG_POS_Z,
            surface: { type: "span", length: contact, radius: MEASURE.times(0.5, endThickness) },
          },
          rightEdge: {
            at: [MEASURE.times(0.5, waist), camber, stance],
            turn: [0, Math.SQRT1_2, 0, Math.SQRT1_2],
            surface: { type: "span", length: contact, radius: MEASURE.times(0.5, endThickness) },
          },
        },
      },
      heelPiece: {
        solids: {
          heelPiece: {
            material: "plastic",
            color: colors.binding,
            weight: { type: "allocated" },
            shape: {
              type: "box",
              width: bindingWidth,
              height: bindingHeight,
              depth: bindingLength,
            },
            at: [0, MEASURE.plus(deckTop, halfBindH), heelZ],
            drawing: dressOf(SPORT_DRESSES.ski, "heel-piece"),
          },
        },
      },
    },
    joints: {
      heelLift: {
        type: "hinge",
        parent: "ski",
        child: "heelPiece",
        at: [0, deckTop, MEASURE.plus(heelZ, MEASURE.times(0.5, bindingLength))],
        turn: PART_FRAMES.Y_TO_POS_X,
        range: [0, heelLift],
      },
    },
    exports: {
      controls: {
        bindingRelease: { channel: "bindingRelease" },
      },
    },
    rig: {
      channels: [releaseChannel("bindingRelease")],
      couplings: [shutUntil("heelLift", "bindingRelease", 0)],
    },
    totalKg: massKg,
  });
}
