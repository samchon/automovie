import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { circleOutline } from "../device-parts/circleOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { thinnedRoll } from "../rig-ties/thinnedRoll";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";
import { canvasClearance } from "./canvasClearance";
import { clinicalDress } from "./clinicalDress";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const POLES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

const ENDS = [
  { end: "Head", sign: -1 },
  { end: "Foot", sign: 1 },
] as const;

/** Declare a stethoscope, syringe, needle cap, thermometer, bandage roll or stretcher as a part. */
export function declareClinicalMedicalPart(
  params: AutoMovieArchetypeClinicalMedical.IPartParams,
  reference: typeof AutoMovieArchetypeClinicalMedical.REFERENCE,
): IAutoMoviePartAssembly {
  switch (params.kind) {
    case undefined:
    case "stethoscope":
      return declareStethoscopePart(params, reference.stethoscope);
    case "syringe":
      return declareSyringePart(params, reference.syringe);
    case "needleCap":
      return declareNeedleCapPart(params, reference.needleCap);
    case "medicalThermometer":
      return declareThermometerPart(params, reference.medicalThermometer);
    case "bandageRoll":
      return declareBandageRollPart(params, reference.bandageRoll);
    case "stretcher":
      return declareStretcherPart(params, reference.stretcher);
  }
}

function declareStethoscopePart(
  params: Extract<AutoMovieArchetypeClinicalMedical.IPartParams, { kind?: "stethoscope" }>,
  reference: typeof AutoMovieArchetypeClinicalMedical.REFERENCE.stethoscope,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build = { ...CLINICAL_BUILDS.stethoscope, ...params.build };
  const colors = { ...CLINICAL_COLORS.stethoscope, ...params.colors };
  const {
    chestDiameter,
    chestThickness,
    tubeDiameter,
    stemLength,
    armLength,
    earSpread,
    earDiameter,
  } = size;

  const tubeR: Measure = times(0.5, tubeDiameter);
  const chestR: Measure = times(0.5, chestDiameter);
  const { heights } = build.chest;
  const discH: Measure = times(heights.disc, chestThickness);
  const over = (share: number): Measure => times(share - heights.disc, chestThickness);
  const neckR: Measure = times(0.5 * build.chest.neck, chestDiameter);
  const midShare: number = 0.5 * (heights.waist[0] + heights.waist[1]);
  const stemEndZ: Measure = less(stemLength, chestDiameter);
  const yokeArmX: Measure = times(build.yoke.arms, tubeDiameter);
  const elbowX: Measure = times(build.bow.out, earSpread);
  const elbowZ: Measure = times(-build.bow.back, armLength);
  const earX: Measure = times(0.5, earSpread);
  const earY: Measure = times(0.5, earDiameter);
  const earZ: Measure = times(-1, armLength);
  const springX: Measure = times(0.5, plus(yokeArmX, elbowX));
  const springZ: Measure = times(0.5, elbowZ);

  const pieces: Record<string, IObjectPart.IPiece> = {
    diaphragm: rodPiece(times(0.5 * build.chest.diaphragm, chestDiameter), discH, {
      matter: "plastic",
      color: colors.diaphragm,
      at: [0, times(0.5, discH), stemLength],
    }),
    chest: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: chestR },
          { y: over(heights.rim), outer: chestR },
          { y: over(heights.waist[0]), outer: neckR },
          { y: over(heights.waist[1]), outer: neckR },
          {
            y: over(heights.bell),
            outer: times(0.5 * build.chest.bell, chestDiameter),
            inner: times(0.5 * build.chest.cup, chestDiameter),
          },
        ],
      },
      matter: "steel",
      volume: product<string>(Math.PI, chestR, chestR, over(heights.bell), 0.6),
      color: colors.metal,
      at: [0, discH, stemLength],
    },
    chestStem: rodBetween(
      times(0.5 * build.chestStem, tubeDiameter),
      [0, tubeR, stemEndZ],
      [0, times(midShare, chestThickness), less(stemLength, times(build.chest.stem, chestDiameter))],
      { matter: "steel", color: colors.metal },
    ),
    stem:
      params.tube !== undefined
        ? {
            shape: {
              type: "path",
              points: [
                { x: 0, y: tubeR, z: 0 },
                { x: 0, y: tubeR, z: stemEndZ },
              ],
              radius: tubeR,
              round: true,
            },
            matter: "rubber",
            volume: product<string>(Math.PI, tubeR, tubeR, stemEndZ),
            color: colors.tube,
            yields: { type: "cord", matter: params.tube },
          }
        : rodPiece(tubeR, stemEndZ, {
            matter: "rubber",
            color: colors.tube,
            at: [0, tubeR, times(0.5, stemEndZ)],
            turn: OBJECT_TURNS.Y_TO_POS_Z,
          }),
    yoke: boxPiece(
      [
        times(build.yoke.width, tubeDiameter),
        tubeDiameter,
        times(build.yoke.length, tubeDiameter),
      ],
      { matter: "rubber", color: colors.tube, at: [0, tubeR, 0] },
    ),
    leftArm: rodBetween(tubeR, [yokeArmX, tubeR, 0], [elbowX, tubeR, elbowZ], {
      matter: "rubber",
      color: colors.tube,
    }),
    rightArm: rodBetween(
      tubeR,
      [times(-1, yokeArmX), tubeR, 0],
      [times(-1, elbowX), tubeR, elbowZ],
      { matter: "rubber", color: colors.tube },
    ),
    leftEarTube: rodBetween(
      times(0.5 * build.earTube, tubeDiameter),
      [elbowX, tubeR, elbowZ],
      [earX, earY, earZ],
      { matter: "steel", color: colors.metal },
    ),
    rightEarTube: rodBetween(
      times(0.5 * build.earTube, tubeDiameter),
      [times(-1, elbowX), tubeR, elbowZ],
      [times(-1, earX), earY, earZ],
      { matter: "steel", color: colors.metal },
    ),
    leftEarpiece: ballPiece(earY, {
      matter: "rubber",
      color: colors.tips,
      at: [earX, earY, earZ],
    }),
    rightEarpiece: ballPiece(earY, {
      matter: "rubber",
      color: colors.tips,
      at: [times(-1, earX), earY, earZ],
    }),
    headSpring: rodPiece(times(0.5 * build.spring, tubeDiameter), times(2, springX), {
      matter: "steel",
      color: colors.metal,
      at: [0, tubeR, springZ],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
  };

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, clinicalDress({ kind: "stethoscope", build: params.build })),
    sites: {
      chestpiece: {
        at: [0, 0, stemLength],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: chestDiameter, depth: chestDiameter },
        matter: "plastic",
      },
      chestGrip: {
        at: [0, times(midShare, chestThickness), stemLength],
        surface: { type: "round", radius: neckR },
        matter: "steel",
      },
      leftEarpiece: {
        at: [earX, earY, less(earZ, earY)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "rubber",
      },
      rightEarpiece: {
        at: [times(-1, earX), earY, less(earZ, earY)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "rubber",
      },
      tubeRoot: {
        at: [0, tubeR, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "rubber",
      },
      neckDrape: {
        at: [0, tubeR, times(0.5, stemEndZ)],
        surface: { type: "span", length: times(build.drape, stemLength), radius: tubeR },
        matter: "rubber",
      },
    },
  });
}

function declareSyringePart(
  params: Extract<AutoMovieArchetypeClinicalMedical.IPartParams, { kind: "syringe" }>,
  reference: typeof AutoMovieArchetypeClinicalMedical.REFERENCE.syringe,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build = { ...CLINICAL_BUILDS.syringe, ...params.build };
  const colors = { ...CLINICAL_COLORS.syringe, ...params.colors };
  const {
    barrelLength,
    barrelDiameter,
    flangeDiameter,
    needleLength,
    needleDiameter,
    stroke,
  } = size;

  const radius: Measure = times(0.5, barrelDiameter);
  const bore: Measure = times(1 - 2 * build.wall, radius);
  const front: Measure = times(0.5, barrelLength);
  const back: Measure = times(-0.5, barrelLength);
  const plate: Measure = times(build.plate, barrelDiameter);
  const axisY: Measure = times(0.5, flangeDiameter);
  const rodLength: Measure = plus(barrelLength, plate);
  const sealX: Measure = less(front, plate);
  const rodX: Measure = less(sealX, rodLength);
  const thumbX: Measure = less(rodX, plate);
  const ahead = (diameters: number): Measure => plus(front, times(diameters, barrelDiameter));
  const { shoulder, hub, rod } = build;
  const hubLen: Measure = times(hub.length, barrelDiameter);
  const restDia: Measure = times(build.rest, flangeDiameter);

  const pieces: Record<string, IObjectPart.IPiece> = {
    barrel: rodPiece(radius, barrelLength, {
      bore,
      matter: "plastic",
      color: colors.barrel,
      at: [0, axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
    flange: rodPiece(axisY, plate, {
      bore,
      matter: "plastic",
      color: colors.barrel,
      at: [less(back, times(0.5, plate)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
    shoulder: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius },
          { y: times(shoulder.rim, barrelDiameter), outer: radius },
          { y: times(shoulder.length, barrelDiameter), outer: times(shoulder.width, radius) },
        ],
      },
      matter: "plastic",
      volume: product<string>(Math.PI, radius, radius, times(shoulder.length, barrelDiameter), 0.7),
      color: colors.barrel,
      at: [front, axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    },
    hub: rodPiece(times(hub.width, radius), hubLen, {
      matter: "plastic",
      color: colors.hub,
      at: [ahead(shoulder.length + 0.5 * hub.length), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
    needle: rodPiece(times(0.5, needleDiameter), needleLength, {
      matter: "steel",
      color: colors.needle,
      at: [plus(ahead(shoulder.length + hub.length), times(0.5, needleLength)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
    seal: rodPiece(times(1 - build.clear, bore), plate, {
      matter: "rubber",
      color: colors.seal,
      at: [plus(sealX, times(0.5, plate)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "plunger",
    }),
    rod: boxPiece(
      [rodLength, times(rod.width, barrelDiameter), times(rod.web, barrelDiameter)],
      {
        matter: "plastic",
        color: colors.plunger,
        at: [plus(rodX, times(0.5, rodLength)), axisY, 0],
        on: "plunger",
      },
    ),
    rodRib: boxPiece(
      [rodLength, times(rod.web, barrelDiameter), times(rod.width, barrelDiameter)],
      {
        matter: "plastic",
        color: colors.plunger,
        at: [plus(rodX, times(0.5, rodLength)), axisY, 0],
        on: "plunger",
      },
    ),
    thumbRest: rodPiece(times(0.5, restDia), plate, {
      matter: "plastic",
      color: colors.plunger,
      at: [plus(thumbX, times(0.5, plate)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "plunger",
    }),
  };

  build.marks.forEach((share, index) => {
    pieces[`mark${index}`] = rodPiece(
      times(1 + build.clear, radius),
      times(build.line, barrelLength),
      {
        bore: radius,
        matter: "plastic",
        color: colors.marks,
        at: [times(share, barrelLength), axisY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
      },
    );
  });

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, clinicalDress({ kind: "syringe", build: params.build })),
    moves: {
      plunger: {
        type: "slide",
        at: [thumbX, axisY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [0, stroke],
      },
    },
    sites: {
      plungerPad: {
        on: "plunger",
        at: [thumbX, axisY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "rectangle", width: restDia, depth: restDia },
        matter: "plastic",
      },
      barrelGrip: {
        at: [0, axisY, 0],
        surface: { type: "span", length: barrelLength, radius },
        matter: "plastic",
      },
      flange: {
        at: [less(back, times(0.5, plate)), axisY, 0],
        surface: { type: "span", length: flangeDiameter, radius: times(0.5, plate) },
        matter: "plastic",
      },
      needleTip: {
        at: [plus(ahead(shoulder.length + hub.length), needleLength), axisY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "steel",
      },
      capSeat: {
        at: [ahead(shoulder.length + hub.length / 10), axisY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}

function declareNeedleCapPart(
  params: Extract<AutoMovieArchetypeClinicalMedical.IPartParams, { kind: "needleCap" }>,
  reference: typeof AutoMovieArchetypeClinicalMedical.REFERENCE.needleCap,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build = { ...CLINICAL_BUILDS.needleCap, ...params.build };
  const colors = { ...CLINICAL_COLORS.needleCap, ...params.colors };
  const { barrelDiameter, capLength } = size;

  const barrelR: Measure = times(0.5, barrelDiameter);
  const radius: Measure = times(build.width, barrelR);
  const endLen: Measure = times(2 * build.end, barrelR);
  const wallLen: Measure = less(capLength, endLen);
  const half: Measure = times(0.5, capLength);

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        wall: rodPiece(radius, wallLen, {
          bore: times(build.bore, barrelR),
          matter: "plastic",
          color: colors.cap,
          at: [plus(times(-1, half), times(0.5, wallLen)), radius, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        }),
        end: rodPiece(radius, endLen, {
          matter: "plastic",
          color: colors.cap,
          at: [less(half, times(0.5, endLen)), radius, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        }),
      },
      clinicalDress({ kind: "needleCap", build: params.build }),
    ),
    sites: {
      grip: {
        at: [0, radius, 0],
        surface: { type: "span", length: capLength, radius },
        matter: "plastic",
      },
      seat: {
        at: [times(-1, half), radius, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}

function declareThermometerPart(
  params: Extract<AutoMovieArchetypeClinicalMedical.IPartParams, { kind: "medicalThermometer" }>,
  reference: typeof AutoMovieArchetypeClinicalMedical.REFERENCE.medicalThermometer,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build = { ...CLINICAL_BUILDS.medicalThermometer, ...params.build };
  const colors = { ...CLINICAL_COLORS.medicalThermometer, ...params.colors };
  const { length, width, thickness, probeLength, probeDiameter, buttonSize, travel } = size;

  const front: Measure = times(0.5, length);
  const { window: win, plate, nose, grip, screen } = build;
  const floor: Measure = times(1 - build.cover, thickness);
  const coverH: Measure = times(build.cover, thickness);
  const axisY: Measure = times(build.axis, thickness);
  const keyX: Measure = times(build.key, length);
  const windowX: Measure = times(win.along, length);
  const screenLength: Measure = times(screen.fill * win.length, length);
  const screenWidth: Measure = times(screen.fill * win.width, width);
  const screenH: Measure = times(screen.thickness, thickness);
  const keyH: Measure = plus(coverH, times(0.5, travel));
  const keyBaseY: Measure = plus(floor, travel);
  const keyTopY: Measure = plus(keyBaseY, keyH);

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        body: boxPiece([length, floor, width], {
          matter: "plastic",
          color: colors.case,
          at: [0, times(0.5, floor), 0],
        }),
        cover: {
          shape: {
            type: "extrusion",
            depth: coverH,
            outer: roundedOutline<string>(
              times(plate.length, length),
              times(plate.width, width),
              times(plate.corner, width),
            ),
            holes: [
              roundedOutline<string>(
                times(win.length, length),
                times(win.width, width),
                times(win.corner, width),
                { x: windowX, y: 0 },
              ),
              circleOutline<string>(times(0.5 * build.keyhole, buttonSize), { x: keyX, y: 0 }),
            ],
          },
          matter: "plastic",
          volume: product<string>(
            times(plate.length, length),
            times(plate.width, width),
            coverH,
            0.7,
          ),
          color: colors.cover,
          at: [0, plus(floor, times(0.5, coverH)), 0],
          turn: tilted("x", 90),
        },
        nose: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: times(0.5 * nose.root, thickness) },
              { y: times(nose.length, length), outer: times(0.5 * nose.tip, probeDiameter) },
            ],
          },
          matter: "plastic",
          volume: product<string>(
            Math.PI,
            times(0.25 * nose.root * nose.root, times(thickness, thickness)),
            times(nose.length, length),
            0.5,
          ),
          color: colors.case,
          at: [front, axisY, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        },
        probe: rodPiece(times(0.5, probeDiameter), probeLength, {
          matter: "steel",
          color: colors.probe,
          at: [plus(front, times(0.5, probeLength)), axisY, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        }),
        screen: boxPiece([screenLength, screenH, screenWidth], {
          matter: "glass",
          color: colors.screen,
          at: [windowX, plus(floor, times(0.5, screenH)), 0],
        }),
        key: rodPiece(times(0.5, buttonSize), keyH, {
          matter: "plastic",
          color: colors.key,
          at: [keyX, plus(keyBaseY, times(0.5, keyH)), 0],
          on: "button",
        }),
      },
      clinicalDress({ kind: "medicalThermometer", build: params.build }),
    ),
    moves: {
      button: {
        type: "slide",
        at: [keyX, keyTopY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        range: [0, travel],
      },
    },
    sites: {
      buttonPad: {
        on: "button",
        at: [keyX, keyTopY, 0],
        surface: { type: "rectangle", width: buttonSize, depth: buttonSize },
        matter: "plastic",
      },
      grip: {
        at: [times(grip.along, length), times(0.5, floor), 0],
        surface: { type: "span", length: times(grip.length, length), radius: times(0.5, width) },
        matter: "plastic",
      },
      probeTip: {
        at: [plus(front, probeLength), axisY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "steel",
      },
      face: {
        at: [windowX, plus(floor, screenH), 0],
        surface: { type: "rectangle", width: screenLength, depth: screenWidth },
        matter: "glass",
      },
    },
  });
}

function declareBandageRollPart(
  params: Extract<AutoMovieArchetypeClinicalMedical.IPartParams, { kind: "bandageRoll" }>,
  reference: typeof AutoMovieArchetypeClinicalMedical.REFERENCE.bandageRoll,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build = { ...CLINICAL_BUILDS.bandageRoll, ...params.build };
  const colors = { ...CLINICAL_COLORS.bandageRoll, ...params.colors };
  const { diameter, coreDiameter, width, tailLength, tailThickness } = size;

  const radius: Measure = times(0.5, diameter);
  const core: Measure = times(0.5, coreDiameter);
  const rollY: Measure = plus(tailThickness, radius);
  const thinned = thinnedRoll<string>(radius, core);
  const tailStartZ: Measure = times(-build.under, diameter);

  return declareObjectPart({
    kg,
    pieces: {
      roll: rodPiece(radius, width, {
        bore: core,
        matter: "fabric",
        color: colors.cloth,
        at: [0, rollY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        on: "settle",
        form: {
          control: "thinning",
          rows: [
            { at: 0 },
            {
              at: 1,
              shape: {
                type: "tube",
                stations: [
                  { y: times(-0.5, width), outer: thinned.left, inner: core },
                  { y: times(0.5, width), outer: thinned.left, inner: core },
                ],
              },
            },
          ],
        },
      }),
      tail: {
        ...boxPiece([width, tailThickness, tailLength], {
          matter: "fabric",
          color: colors.cloth,
          at: [0, times(0.5, tailThickness), plus(tailStartZ, times(0.5, tailLength))],
        }),
        drawing: APPARATUS_DRESSES.sheetY,
      },
    },
    moves: {
      settle: {
        type: "slide",
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        range: [0, thinned.most],
        drive: "follower",
      },
    },
    rig: {
      channels: [{ id: "unwound", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      couplings: [
        {
          type: "formula",
          id: "settling",
          leader: { of: "unwound" },
          follower: { of: "settle" },
          value: thinned.value,
        },
        {
          type: "table",
          id: "winding",
          leader: { of: "settle" },
          follower: { of: "thinning" },
          rows: [{ leader: 0, follower: 0 }, { leader: thinned.most, follower: 1 }],
        },
      ],
    },
    sites: {
      rollCore: {
        on: "settle",
        at: [0, rollY, 0],
        surface: { type: "span", length: width, radius },
        matter: "fabric",
      },
      tailEnd: {
        at: [0, times(0.5, tailThickness), plus(tailStartZ, tailLength)],
        surface: { type: "span", length: width, radius: times(0.5, tailThickness) },
        matter: "fabric",
      },
    },
  });
}

function declareStretcherPart(
  params: Extract<AutoMovieArchetypeClinicalMedical.IPartParams, { kind: "stretcher" }>,
  reference: typeof AutoMovieArchetypeClinicalMedical.REFERENCE.stretcher,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build = { ...CLINICAL_BUILDS.stretcher, ...params.build };
  const colors = { ...CLINICAL_COLORS.stretcher, ...params.colors };
  const { length, width, poleDiameter, handleLength, thickness, footHeight } = size;

  const bare: number = (1 - build.gripLength) / 4;
  const radius: Measure = times(0.5, poleDiameter);
  const poleY: Measure = plus(footHeight, radius);
  const poleLen: Measure = plus(length, times(2, handleLength));
  const sleeveLen: Measure = times(build.sleeve, length);
  const gripLen: Measure = times(build.gripLength, handleLength);
  const canvasLow: Measure = plus(poleY, radius);
  const { sag } = params;

  const slung = (load: number) => {
    const west: Measure = times(-0.5, width);
    const east: Measure = times(0.5, width);
    const hang = { bow: { x: 0, y: -load * (sag ?? 0) }, segments: 8 };
    return {
      type: "extrusion" as const,
      depth: length,
      outer: [
        { x: west, y: 0 },
        hang,
        { x: east, y: 0 },
        { x: east, y: thickness },
        hang,
        { x: west, y: thickness },
      ],
    };
  };

  const pieces: Record<string, IObjectPart.IPiece> = {
    canvas:
      sag === undefined
        ? boxPiece([width, thickness, length], {
            matter: "fabric",
            color: colors.canvas,
            at: [0, plus(canvasLow, times(0.5, thickness)), 0],
          })
        : {
            shape: slung(0),
            matter: "fabric",
            volume: product<string>(width, thickness, length),
            color: colors.canvas,
            at: [0, canvasLow, 0],
            sites: {
              top: {
                at: [0, thickness, 0],
                surface: { type: "rectangle", width, depth: length },
                matter: "fabric",
              },
            },
            form: {
              control: "load",
              rows: [
                { at: 0 },
                { at: 1, shape: slung(1), sites: { top: [0, less(thickness, sag), 0] } },
              ],
            },
          },
  };

  for (const { side, sign } of POLES) {
    const x: Measure = times(0.5 * sign, width);
    pieces[`${side}Pole`] = rodPiece(radius, poleLen, {
      matter: "aluminium",
      color: colors.poles,
      at: [x, poleY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
    pieces[`${side}Sleeve`] = rodPiece(plus(radius, thickness), sleeveLen, {
      bore: radius,
      matter: "fabric",
      color: colors.canvas,
      at: [x, poleY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
  }

  for (const { end, sign } of ENDS) {
    pieces[`spreader${end}`] = rodPiece(times(0.5 * build.bar, poleDiameter), width, {
      matter: "aluminium",
      color: colors.spreaders,
      at: [0, poleY, times(build.spreaders * sign, length)],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    });
  }

  const sites: Record<string, IObjectPart.ISite> = {};
  if (sag === undefined)
    sites.top = {
      at: [0, plus(canvasLow, thickness), 0],
      surface: { type: "rectangle", width, depth: length },
      matter: "fabric",
    };

  for (const { side, sign } of POLES) {
    const x: Measure = times(0.5 * sign, width);
    for (const { end, sign: endSign } of ENDS) {
      const partName: string = `${side}${end}Handle`;
      const gripCenterZ: Measure =
        endSign === 1
          ? plus(times(0.5, length), times(1 - 0.5 * build.gripLength - bare, handleLength))
          : plus(times(-0.5, length), times(bare + 0.5 * build.gripLength - 1, handleLength));
      const footZ: Measure = times(build.spreaders * endSign, length);
      pieces[`${partName}Grip`] = rodPiece(times(0.5 * build.grip, poleDiameter), gripLen, {
        bore: radius,
        matter: "rubber",
        color: colors.grips,
        at: [x, poleY, gripCenterZ],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      });
      pieces[`${partName}Foot`] = rodPiece(times(0.5 * build.foot, poleDiameter), poleY, {
        matter: "aluminium",
        color: colors.spreaders,
        at: [x, times(0.5, poleY), footZ],
      });
      sites[`${side}${end}Grip`] = {
        at: [x, poleY, gripCenterZ],
        surface: {
          type: "span",
          length: gripLen,
          radius: times(0.5 * build.grip, poleDiameter),
        },
        matter: "rubber",
      };
    }
  }

  const stretcher = declareObjectPart({
    kg,
    pieces: dressPieces(pieces, clinicalDress({ kind: "stretcher", build: params.build })),
    sites,
  });
  if (sag === undefined) return stretcher;
  const units = { footHeight: "m", poleDiameter: "m" } as const;
  return {
    ...stretcher,
    uses: {
      ...stretcher.uses,
      canvas: {
        ...stretcher.uses.canvas!,
        draw: {
          family: "stretcher",
          units,
          limits: authoredLimits(units, {
            footHeight: "The feet hold the poles above the ground.",
            poleDiameter: "The canvas rests on the poles.",
          }),
          constraints: [canvasClearance(sag)],
        },
        bindings: { footHeight, poleDiameter },
      },
    },
  };
}
