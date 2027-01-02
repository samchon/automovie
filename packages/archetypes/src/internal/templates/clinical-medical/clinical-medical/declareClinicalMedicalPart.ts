import { CLINICAL_MEDICAL_REFERENCE } from "./CLINICAL_MEDICAL_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../../../templates/props/AutoMovieArchetypeClinicalMedical";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { circleOutline } from "../device-parts/circleOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { thinnedRoll } from "../rig-ties/thinnedRoll";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_COLORS } from "./CLINICAL_COLORS";
import { CLINICAL_UNITS } from "./CLINICAL_UNITS";
import { HUB_SEAT_SHARE } from "./HUB_SEAT_SHARE";
import { clinicalDraw } from "./clinicalDraw";
import { clinicalChestDrawing } from "./clinicalChestDrawing";
import { clinicalDress } from "./clinicalDress";
import { stretcherCanvas } from "./stretcherCanvas";
import { stretcherEnds } from "./stretcherEnds";

type Measure = IObjectPart.Measure;

const POLES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

/** Declare a stethoscope, syringe, needle cap, thermometer, bandage roll or stretcher as a part. */
export function declareClinicalMedicalPart(
  params: AutoMovieArchetypeClinicalMedical.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeClinicalMedical.REFERENCE = CLINICAL_MEDICAL_REFERENCE;
  const assembly = equipment(params, reference);
  const bindings: Partial<Record<AutoMovieArchetypeClinicalMedical.Dimension, Measure>> = {
    ...reference[params.kind ?? "stethoscope"],
  };
  delete bindings.mass;
  for (const key of Object.keys(CLINICAL_UNITS) as AutoMovieArchetypeClinicalMedical.Dimension[]) {
    if (key === "mass") continue;
    const value = key === "sag" ? (params.kind === "stretcher" ? params.sag : undefined) : params[key];
    if (value !== undefined) bindings[key] = value;
  }
  const base = assembly.uses[assembly.base]!;
  return AutoMovieArchetypePart.assemble({
    ...assembly,
    uses: {
      ...assembly.uses,
      [assembly.base]: AutoMovieArchetypePart.use(base.part, {
        ...base,
        draw: clinicalDraw(params),
        bindings,
      }),
    },
  });
}

function equipment(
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

  const tubeR: Measure = scaled(0.5, tubeDiameter);
  const chestR: Measure = scaled(0.5, chestDiameter);
  const discR: Measure = scaled(build.chest.diaphragm, chestR);
  const { heights } = build.chest;
  const discH: Measure = scaled(heights.disc, chestThickness);
  const over = (share: number): Measure => difference(scaled(share, chestThickness), discH);
  const neckR: Measure = scaled(build.chest.neck, chestR);
  const neckY: Measure = scaled(0.5, sum(
    scaled(heights.waist[0], chestThickness),
    scaled(heights.waist[1], chestThickness),
  ));
  const stemEndZ: Measure = difference(stemLength, chestDiameter);
  const yokeArmX: Measure = scaled(build.yoke.arms, tubeDiameter);
  const elbowX: Measure = scaled(build.bow.out, earSpread);
  const elbowZ: Measure = scaled(-1, scaled(build.bow.back, armLength));
  const earX: Measure = scaled(0.5, earSpread);
  const earY: Measure = scaled(0.5, earDiameter);
  const earZ: Measure = scaled(-1, armLength);
  const springX: Measure = scaled(0.5, sum(yokeArmX, elbowX));
  const springZ: Measure = scaled(0.5, elbowZ);
  const drape: IObjectPart.ISite = {
    holds: { turnX: { type: "open" } },
    surface: { type: "span", length: scaled(build.drape, stemLength), radius: tubeR },
    matter: "rubber",
  };

  const pieces: Record<string, IObjectPart.IPiece> = {
    diaphragm: rodPiece(discR, discH, {
      matter: "plastic",
      color: colors.diaphragm,
      at: [0, scaled(0.5, discH), stemLength],
      sites: {
        chestpiece: {
          at: [0, scaled(-0.5, discH), 0],
          turn: OBJECT_TURNS.Y_TO_NEG_Y,
          surface: { type: "round", radius: discR },
          matter: "plastic",
        },
      },
    }),
    chest: {
      drawing: clinicalChestDrawing(build.chest),
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: chestR },
          { y: over(heights.rim), outer: chestR },
          { y: over(heights.waist[0]), outer: neckR },
          { y: over(heights.waist[1]), outer: neckR },
          {
            y: over(heights.bell),
            outer: scaled(build.chest.bell, chestR),
            inner: scaled(build.chest.cup, chestR),
          },
        ],
      },
      matter: "steel",
      color: colors.metal,
      at: [0, discH, stemLength],
      sites: {
        chestGrip: {
          at: [0, difference(neckY, discH), 0],
          holds: { turnY: { type: "open" } },
          surface: { type: "round", radius: neckR },
          matter: "steel",
        },
      },
    },
    chestStem: rodBetween(
      scaled(build.chestStem, tubeR),
      [0, tubeR, stemEndZ],
      [0, neckY, difference(stemLength, scaled(build.chest.stem, chestDiameter))],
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
            color: colors.tube,
            at: [0, tubeR, 0],
            mount: [0, tubeR, 0],
            yields: { type: "cord", matter: params.tube },
            sites: {
              neckDrape: {
                ...drape,
                turn: OBJECT_TURNS.X_TO_POS_Z,
                at: [0, tubeR, scaled(0.5, stemEndZ)],
              },
            },
          }
        : rodPiece(tubeR, stemEndZ, {
            matter: "rubber",
            color: colors.tube,
            at: [0, tubeR, scaled(0.5, stemEndZ)],
            turn: OBJECT_TURNS.Y_TO_POS_Z,
            sites: { neckDrape: { ...drape, turn: OBJECT_TURNS.UPRIGHT_FACING_NEG_Z } },
          }),
    yoke: {
      shape: bevelledBlock(
        "yoke",
        { x: scaled(build.yoke.width, tubeDiameter), y: tubeDiameter, z: scaled(build.yoke.length, tubeDiameter) },
        scaled(build.yoke.bevel, tubeDiameter),
        colors.tube,
      ).shape,
      matter: "rubber",
      color: colors.tube,
      at: [0, tubeR, 0],
    },
    leftArm: rodBetween(tubeR, [yokeArmX, tubeR, 0], [elbowX, tubeR, elbowZ], {
      matter: "rubber",
      color: colors.tube,
    }),
    rightArm: rodBetween(
      tubeR,
      [scaled(-1, yokeArmX), tubeR, 0],
      [scaled(-1, elbowX), tubeR, elbowZ],
      { matter: "rubber", color: colors.tube },
    ),
    leftEarTube: rodBetween(
      scaled(build.earTube, tubeR),
      [elbowX, tubeR, elbowZ],
      [earX, earY, earZ],
      { matter: "steel", color: colors.metal },
    ),
    rightEarTube: rodBetween(
      scaled(build.earTube, tubeR),
      [scaled(-1, elbowX), tubeR, elbowZ],
      [scaled(-1, earX), earY, earZ],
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
      at: [scaled(-1, earX), earY, earZ],
    }),
    headSpring: rodPiece(scaled(build.spring, tubeR), scaled(2, springX), {
      matter: "steel",
      color: colors.metal,
      at: [0, tubeR, springZ],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
  };

  const carried = ["diaphragm", "chest", "chestStem"];
  if (params.tube !== undefined)
    pieces.stem = {
      ...pieces.stem!,
      ports: Object.fromEntries(carried.map((name) => [name, placedPort(pieces[name]!)])),
    };
  const assembly = declareObjectPart({
    kg,
    pieces: dressPieces(pieces, clinicalDress.stethoscope),
    rig: { symmetries: sidesAlike([["leftEarpiece", "rightEarpiece"]]) },
    sites: {
      leftEarpiece: {
        at: [earX, earY, difference(earZ, earY)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "rubber",
      },
      rightEarpiece: {
        at: [scaled(-1, earX), earY, difference(earZ, earY)],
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
    },
  });
  if (params.tube === undefined) return assembly;
  // The yoke holds the tube. Its loose end carries the chestpiece.
  const joins = { ...assembly.joins };
  for (const name of carried)
    joins[`${name}Mount`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stem", name), AutoMovieArchetypePart.ref(name, "base"));
  return AutoMovieArchetypePart.assemble({ ...assembly, joins });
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

  const radius: Measure = scaled(0.5, barrelDiameter);
  const bore: Measure = difference(radius, scaled(build.wall, barrelDiameter));
  const front: Measure = scaled(0.5, barrelLength);
  const back: Measure = scaled(-0.5, barrelLength);
  const plate: Measure = scaled(build.plate, barrelDiameter);
  const axisY: Measure = scaled(0.5, flangeDiameter);
  const rodLength: Measure = sum(barrelLength, plate);
  const sealX: Measure = difference(front, plate);
  const rodX: Measure = difference(sealX, rodLength);
  const thumbX: Measure = difference(rodX, plate);
  const { shoulder, hub, rod } = build;
  const shoulderEnd: Measure = sum(front, scaled(shoulder.length, barrelDiameter));
  const hubLen: Measure = scaled(hub.length, barrelDiameter);
  const hubEnd: Measure = sum(shoulderEnd, hubLen);
  const restDia: Measure = scaled(build.rest, flangeDiameter);
  const capSeat: IObjectPart.IPort = {
    at: [sum(shoulderEnd, scaled(HUB_SEAT_SHARE, hubLen)), axisY, 0],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  };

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
      at: [difference(back, scaled(0.5, plate)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
    shoulder: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius },
          { y: scaled(shoulder.rim, barrelDiameter), outer: radius },
          { y: scaled(shoulder.length, barrelDiameter), outer: scaled(shoulder.width, radius) },
        ],
      },
      matter: "plastic",
      color: colors.barrel,
      at: [front, axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    },
    hub: rodPiece(scaled(hub.width, radius), hubLen, {
      matter: "plastic",
      color: colors.hub,
      at: [sum(shoulderEnd, scaled(0.5, hubLen)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
    needle: rodPiece(scaled(0.5, needleDiameter), needleLength, {
      matter: "steel",
      color: colors.needle,
      at: [sum(hubEnd, scaled(0.5, needleLength)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    }),
    seal: rodPiece(difference(bore, scaled(build.clear, bore)), plate, {
      matter: "rubber",
      color: colors.seal,
      at: [sum(sealX, scaled(0.5, plate)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "plunger",
    }),
    rod: boxPiece(
      [rodLength, scaled(rod.width, barrelDiameter), scaled(rod.web, barrelDiameter)],
      {
        matter: "plastic",
        color: colors.plunger,
        at: [sum(rodX, scaled(0.5, rodLength)), axisY, 0],
        on: "plunger",
      },
    ),
    rodRib: boxPiece(
      [rodLength, scaled(rod.web, barrelDiameter), scaled(rod.width, barrelDiameter)],
      {
        matter: "plastic",
        color: colors.plunger,
        at: [sum(rodX, scaled(0.5, rodLength)), axisY, 0],
        on: "plunger",
      },
    ),
    thumbRest: rodPiece(scaled(0.5, restDia), plate, {
      matter: "plastic",
      color: colors.plunger,
      at: [sum(thumbX, scaled(0.5, plate)), axisY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "plunger",
    }),
  };

  const line: Measure = scaled(build.line, barrelLength);
  build.marks.forEach((share, index) => {
    pieces[`mark${index}`] = rodPiece(
      sum(radius, scaled(build.clear, radius)),
      line,
      {
        bore: radius,
        matter: "plastic",
        color: colors.marks,
        at: [sum(scaled(share, barrelLength), scaled(0.5, line)), axisY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
      },
    );
  });

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, clinicalDress.syringe),
    ports: { capSeat },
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
        turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL,
        surface: { type: "round", radius: scaled(0.5, restDia) },
        matter: "plastic",
      },
      barrelGrip: {
        at: [0, axisY, 0],
        holds: { turnX: { type: "open" } },
        surface: { type: "span", length: barrelLength, radius },
        matter: "plastic",
      },
      flange: {
        turn: OBJECT_TURNS.X_TO_POS_Z,
        at: [difference(back, scaled(0.5, plate)), axisY, 0],
        surface: { type: "span", length: flangeDiameter, radius: scaled(0.5, plate) },
        matter: "plastic",
      },
      needleTip: {
        at: [sum(hubEnd, needleLength), axisY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "steel",
      },
      capSeat: {
        ...capSeat,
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
  // The mating needle and hub constrain the fit without changing the cap's stock.
  const { needleLength: _needle, ...cap } = reference;
  const { size, kg } = ownSizes(cap, params, [
    params.build?.width, params.build?.bore, params.build?.end,
  ]);
  const build = { ...CLINICAL_BUILDS.needleCap, ...params.build };
  const colors = { ...CLINICAL_COLORS.needleCap, ...params.colors };
  const { barrelDiameter, capLength } = size;

  const barrelR: Measure = scaled(0.5, barrelDiameter);
  const radius: Measure = scaled(build.width, barrelR);
  const endLen: Measure = scaled(build.end, barrelDiameter);
  const wallLen: Measure = difference(capLength, endLen);
  const half: Measure = scaled(0.5, capLength);
  const seat: IObjectPart.IPort = {
    at: [scaled(-1, half), radius, 0],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  };

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        wall: rodPiece(radius, wallLen, {
          bore: scaled(build.bore, barrelR),
          matter: "plastic",
          color: colors.cap,
          at: [sum(scaled(-1, half), scaled(0.5, wallLen)), radius, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        }),
        end: rodPiece(radius, endLen, {
          matter: "plastic",
          color: colors.cap,
          at: [difference(half, scaled(0.5, endLen)), radius, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        }),
      },
      clinicalDress.needleCap,
    ),
    ports: { seat },
    sites: {
      grip: {
        at: [0, radius, 0],
        holds: { turnX: { type: "open" } },
        surface: { type: "span", length: capLength, radius },
        matter: "plastic",
      },
      seat: {
        ...seat,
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

  const front: Measure = scaled(0.5, length);
  const { window: win, plate, nose, grip, screen } = build;
  const coverH: Measure = scaled(build.cover, thickness);
  const floor: Measure = difference(thickness, coverH);
  const axisY: Measure = scaled(build.axis, thickness);
  const keyX: Measure = scaled(build.key, length);
  const windowX: Measure = scaled(win.along, length);
  const screenLength: Measure = scaled(screen.fill, scaled(win.length, length));
  const screenWidth: Measure = scaled(screen.fill, scaled(win.width, width));
  const screenH: Measure = scaled(screen.thickness, thickness);
  const keyH: Measure = sum(coverH, scaled(0.5, travel));
  const keyBaseY: Measure = sum(floor, travel);
  const keyTopY: Measure = sum(keyBaseY, keyH);

  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        body: {
          shape: bevelledBlock(
            "body", { x: length, y: floor, z: width }, scaled(build.bevel, thickness), colors.case,
          ).shape,
          matter: "plastic",
          color: colors.case,
          at: [0, scaled(0.5, floor), 0],
        },
        cover: {
          shape: {
            type: "extrusion",
            depth: coverH,
            outer: roundedOutline<string>(
              scaled(plate.length, length),
              scaled(plate.width, width),
              scaled(plate.corner, width),
            ),
            holes: [
              roundedOutline<string>(
                scaled(win.length, length),
                scaled(win.width, width),
                scaled(win.corner, width),
                { x: windowX, y: 0 },
              ),
              circleOutline<string>(scaled(build.keyhole, scaled(0.5, buttonSize)), { x: keyX, y: 0 }),
            ],
          },
          matter: "plastic",
          color: colors.cover,
          at: [0, sum(floor, scaled(0.5, coverH)), 0],
          turn: tilted("x", 90),
        },
        nose: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: scaled(nose.root, scaled(0.5, thickness)) },
              { y: scaled(nose.length, length), outer: scaled(nose.tip, scaled(0.5, probeDiameter)) },
            ],
          },
          matter: "plastic",
          color: colors.case,
          at: [front, axisY, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        },
        probe: rodPiece(scaled(0.5, probeDiameter), probeLength, {
          matter: "steel",
          color: colors.probe,
          at: [sum(front, scaled(0.5, probeLength)), axisY, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X,
        }),
        screen: boxPiece([screenLength, screenH, screenWidth], {
          matter: "glass",
          color: colors.screen,
          at: [windowX, sum(floor, scaled(0.5, screenH)), 0],
        }),
        key: rodPiece(scaled(0.5, buttonSize), keyH, {
          matter: "plastic",
          color: colors.key,
          at: [keyX, sum(keyBaseY, scaled(0.5, keyH)), 0],
          on: "button",
        }),
      },
      clinicalDress.medicalThermometer,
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
        surface: { type: "round", radius: scaled(0.5, buttonSize) },
        matter: "plastic",
      },
      grip: {
        at: [scaled(grip.along, length), scaled(0.5, floor), 0],
        surface: { type: "span", length: scaled(grip.length, length), radius: scaled(0.5, width) },
        matter: "plastic",
      },
      probeTip: {
        at: [sum(front, probeLength), axisY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "steel",
      },
      face: {
        at: [windowX, sum(floor, screenH), 0],
        width: screenLength,
        depth: screenWidth,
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

  const radius: Measure = scaled(0.5, diameter);
  const core: Measure = scaled(0.5, coreDiameter);
  const rollY: Measure = sum(tailThickness, radius);
  const thinned = thinnedRoll<string>(radius, core);
  const tailStartZ: Measure = scaled(-1, scaled(build.under, diameter));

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
          follows: { solid: true, ports: true, mass: "volume" },
          rows: [
            { at: 0 },
            {
              at: 1,
              shape: {
                type: "tube",
                stations: [
                  { y: scaled(-0.5, width), outer: thinned.left, inner: core },
                  { y: scaled(0.5, width), outer: thinned.left, inner: core },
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
          at: [scaled(-0.5, width), scaled(0.5, tailThickness), tailStartZ],
          mount: [scaled(-0.5, width), 0, scaled(-0.5, tailLength)],
          sites: {
            tailEnd: {
              at: [0, 0, scaled(0.5, tailLength)],
              surface: { type: "span", length: width, radius: scaled(0.5, tailThickness) },
              matter: "fabric",
            },
          },
          ...(params.sheet === undefined ? {} : {
            yields: { type: "sheet", along: "z", ...params.sheet },
            pins: {
              left: {
                own: [scaled(0.5, width), 0, scaled(-0.5, tailLength)],
                at: [scaled(0.5, width), scaled(0.5, tailThickness), tailStartZ],
              },
            },
          }),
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
        holds: { turnX: { type: "open" } },
        surface: { type: "span", length: width, radius: core },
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

  const ends = stretcherEnds<string>(length, handleLength, build);
  const radius: Measure = scaled(0.5, poleDiameter);
  const poleY: Measure = sum(footHeight, radius);
  const poleLen: Measure = sum(length, scaled(2, handleLength));
  const sleeveLen: Measure = scaled(build.sleeve, length);
  const gripLen: Measure = scaled(build.gripLength, handleLength);
  const canvasLow: Measure = sum(poleY, radius);
  const sag = params.sheet === undefined ? params.sag : undefined;

  const corner = (side: 1 | -1, end: 1 | -1) => {
    const x = scaled(side, scaled(0.5, width));
    const z = scaled(end, scaled(0.5, length));
    const half = scaled(0.5, thickness);
    return {
      own: [x, 0, z],
      at: [x, sum(canvasLow, half), z],
    } as const;
  };
  const cloth: Pick<IObjectPart.IPiece, "mount" | "at" | "pins" | "yields"> =
    params.sheet === undefined ? {} : {
      yields: { type: "sheet", along: "z", ...params.sheet },
      mount: corner(1, 1).own,
      at: corner(1, 1).at,
      pins: { opposite: corner(-1, -1), left: corner(1, -1), right: corner(-1, 1) },
    };
  const pieces: Record<string, IObjectPart.IPiece> = {
    canvas:
      sag === undefined
        ? boxPiece([width, thickness, length], {
            matter: "fabric",
            color: colors.canvas,
            at: [0, sum(canvasLow, scaled(0.5, thickness)), 0],
            sites: {
              top: {
                at: [0, scaled(0.5, thickness), 0],
                width,
                depth: length,
                surface: { type: "rectangle", width, depth: length },
                matter: "fabric",
              },
            },
            ...cloth,
          })
        : {
            shape: stretcherCanvas<string>(length, width, thickness, 0),
            matter: "fabric",
            color: colors.canvas,
            at: [0, canvasLow, 0],
            ...cloth,
            sites: {
              top: {
                at: [0, thickness, 0],
                width,
                depth: length,
                surface: { type: "rectangle", width, depth: length },
                matter: "fabric",
              },
            },
            form: {
              control: "load",
              follows: { solid: true, ports: true, mass: "kept" },
              rows: [
                { at: 0 },
                { at: 1, shape: stretcherCanvas<string>(length, width, thickness, sag), sites: { top: [0, difference(thickness, sag), 0] } },
              ],
            },
          },
  };

  for (const { side, sign } of POLES) {
    const x: Measure = scaled(sign, scaled(0.5, width));
    pieces[`${side}Pole`] = rodPiece(radius, poleLen, {
      matter: "aluminium",
      color: colors.poles,
      at: [x, poleY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
    pieces[`${side}Sleeve`] = rodPiece(sum(radius, thickness), sleeveLen, {
      bore: radius,
      matter: "fabric",
      color: colors.canvas,
      at: [x, poleY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    });
  }

  for (const { end, spreader } of ends) {
    pieces[`spreader${end}`] = rodPiece(scaled(build.bar, radius), width, {
      matter: "aluminium",
      color: colors.spreaders,
      at: [0, poleY, spreader],
      turn: OBJECT_TURNS.Y_TO_POS_X,
    });
  }

  const sites: Record<string, IObjectPart.ISite> = {};

  for (const { side, sign } of POLES) {
    const x: Measure = scaled(sign, scaled(0.5, width));
    for (const { end, middle: gripCenterZ, spreader: footZ } of ends) {
      const partName: string = `${side}${end}Handle`;
      pieces[`${partName}Grip`] = rodPiece(scaled(build.grip, radius), gripLen, {
        bore: radius,
        matter: "rubber",
        color: colors.grips,
        at: [x, poleY, gripCenterZ],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      });
      pieces[`${partName}Foot`] = rodPiece(scaled(build.foot, radius), poleY, {
        matter: "aluminium",
        color: colors.spreaders,
        at: [x, scaled(0.5, poleY), footZ],
      });
      sites[`${side}${end}Grip`] = {
        turn: OBJECT_TURNS.X_TO_POS_Z,
        at: [x, poleY, gripCenterZ],
        holds: { turnX: { type: "open" } },
        surface: {
          type: "span",
          length: gripLen,
          radius: scaled(build.grip, radius),
        },
        matter: "rubber",
      };
    }
  }

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, clinicalDress.stretcher),
    sites,
    rig: {
      symmetries: sidesAlike([
        ["leftHeadGrip", "rightHeadGrip"],
        ["leftFootGrip", "rightFootGrip"],
      ]),
    },
  });
}
