import type { IAutoMovieModelConstraint, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../../../../templates/props/AutoMovieArchetypeClinicalMedical";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_UNITS } from "./CLINICAL_UNITS";
import { HUB_SEAT_SHARE } from "./HUB_SEAT_SHARE";
import { canvasClearance } from "./canvasClearance";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

const scale = scaled<never>;
const subtract = difference<never>;
const add = sum<never>;

const KINDS = {
  stethoscope: [
    "chestDiameter",
    "chestThickness",
    "tubeDiameter",
    "stemLength",
    "armLength",
    "earSpread",
    "earDiameter",
    "mass",
  ],
  syringe: [
    "barrelLength",
    "barrelDiameter",
    "flangeDiameter",
    "needleLength",
    "needleDiameter",
    "stroke",
    "mass",
  ],
  needleCap: ["barrelDiameter", "needleLength", "capLength", "mass"],
  medicalThermometer: [
    "length",
    "width",
    "thickness",
    "probeLength",
    "probeDiameter",
    "buttonSize",
    "travel",
    "mass",
  ],
  bandageRoll: [
    "diameter",
    "coreDiameter",
    "width",
    "tailLength",
    "tailThickness",
    "mass",
  ],
  stretcher: [
    "length",
    "width",
    "poleDiameter",
    "handleLength",
    "thickness",
    "footHeight",
    "mass",
  ],
} as const satisfies Readonly<
  Record<AutoMovieArchetypeClinicalMedical.Kind, readonly Dimension[]>
>;

/** The same fits govern a standalone instrument and one mounted as a part. */
export function clinicalDraw(
  params: AutoMovieArchetypeClinicalMedical.IParams | AutoMovieArchetypeClinicalMedical.IPartParams,
  fixed?: Partial<Record<Dimension, number>>,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const { hub, plate: seal, wall, rod, marks, line, rest, shoulder, clear } = {
    ...CLINICAL_BUILDS.syringe,
    ...(params.kind === "syringe" ? params.build : undefined),
  };
  const { end, bore, width: capWidth, hub: matingHub = CLINICAL_BUILDS.syringe.hub } = {
    ...CLINICAL_BUILDS.needleCap,
    ...(params.kind === "needleCap" ? params.build : undefined),
  };
  const { yoke, chest, drape } = {
    ...CLINICAL_BUILDS.stethoscope,
    ...(params.kind === undefined || params.kind === "stethoscope" ? params.build : undefined),
  };
  const { cover, plate, window, key, keyhole, nose, screen, axis, grip } = {
    ...CLINICAL_BUILDS.medicalThermometer,
    ...(params.kind === "medicalThermometer" ? params.build : undefined),
  };
  const { under } = {
    ...CLINICAL_BUILDS.bandageRoll,
    ...(params.kind === "bandageRoll" ? params.build : undefined),
  };
  const stretcher = {
    ...CLINICAL_BUILDS.stretcher,
    ...(params.kind === "stretcher" ? params.build : undefined),
  };
  const kinds: Record<AutoMovieArchetypeClinicalMedical.Kind, readonly Dimension[]> = { ...KINDS };
  // Parts allocate their mass among the pieces, or weigh them by their matter.
  if (fixed === undefined)
    for (const kind of Object.keys(kinds) as AutoMovieArchetypeClinicalMedical.Kind[])
      kinds[kind] = kinds[kind].filter((key) => key !== "mass");
  const selected = params.kind ?? "stethoscope";
  const barrelBore = subtract(1, scale(2, wall));
  const fits: Record<AutoMovieArchetypeClinicalMedical.Kind, readonly IAutoMovieModelConstraint<Dimension>[]> = {
    stethoscope: [
      {
        terms: { stemLength: 1, chestDiameter: -1, tubeDiameter: scale(-0.5, yoke.length) },
        minimum: 0,
        reason: "The tube reaches from the yoke to the chestpiece.",
      },
      {
        terms: { earSpread: 1, earDiameter: -1 },
        minimum: 0,
        reason: "The two ear tips stand apart.",
      },
      {
        terms: { chestDiameter: subtract(chest.bell, chest.cup) },
        minimum: 0,
        open: "minimum",
        reason: "The bell has a wall around its mouth.",
      },
      {
        terms: { stemLength: subtract(1, drape), chestDiameter: -1 },
        minimum: 0,
        reason: "The neck span fits on the tube before its metal stem.",
      },
      {
        terms: { tubeDiameter: subtract(scale(0.5, yoke.width), yoke.arms) },
        minimum: 0,
        reason: "The arm axes start inside the yoke.",
      },
      {
        terms: { chestDiameter: subtract(scale(0.5, chest.neck), chest.stem) },
        minimum: 0,
        reason: "The metal stem reaches the neck of the chestpiece.",
      },
    ],
    needleCap: [
      {
        terms: {
          capLength: 1,
          needleLength: -1,
          barrelDiameter: scale(-1, add(end, scale(matingHub.length, subtract(1, HUB_SEAT_SHARE)))),
        },
        minimum: 0,
        reason: "The cap covers the needle and its hub.",
      },
      {
        terms: { barrelDiameter: subtract(bore, matingHub.width) },
        minimum: 0,
        reason: "The cap admits the hub through its bore.",
      },
      {
        terms: { barrelDiameter: subtract(capWidth, bore) },
        minimum: 0,
        open: "minimum",
        reason: "The cap has a wall outside its bore.",
      },
    ],
    syringe: [
      {
        terms: { flangeDiameter: 1, barrelDiameter: -1 },
        minimum: 0,
        reason: "The barrel lies on its flange and not in the floor.",
      },
      {
        terms: { barrelLength: 1, barrelDiameter: scale(-1, seal), stroke: -1 },
        minimum: 0,
        reason: "The seal stays inside the barrel at full stroke.",
      },
      {
        terms: { barrelDiameter: hub.width, needleDiameter: -1 },
        minimum: 0,
        reason: "The needle is thinner than its hub.",
      },
      {
        terms: { barrelDiameter: barrelBore },
        minimum: 0,
        open: "minimum",
        reason: "The barrel wall leaves an open bore.",
      },
      {
        // Both crossed webs have the same corner-to-corner span.
        terms: {
          barrelDiameter: subtract(
            scale(barrelBore, barrelBore),
            add(scale(rod.width, rod.width), scale(rod.web, rod.web)),
          ),
        },
        minimum: 0,
        reason: "The corners of the plunger webs pass through the barrel.",
      },
      {
        terms: { barrelDiameter: subtract(shoulder.length, shoulder.rim) },
        minimum: 0,
        open: "minimum",
        reason: "The shoulder tapers after its straight rim.",
      },
      {
        terms: { flangeDiameter: subtract(1, rest) },
        minimum: 0,
        reason: "The thumb rest clears the floor at the flange height.",
      },
      {
        terms: { barrelDiameter: subtract(1, clear) },
        minimum: 0,
        open: "minimum",
        reason: "The radial clearance leaves a seal inside the bore.",
      },
      ...marks.flatMap((start, index): IAutoMovieModelConstraint<Dimension>[] => [
        {
          terms: { barrelLength: add(0.5, start) },
          minimum: 0,
          reason: `Graduation ${index} starts on the barrel.`,
        },
        {
          terms: { barrelLength: subtract(0.5, add(start, line)) },
          minimum: 0,
          reason: `Graduation ${index} ends before the shoulder.`,
        },
      ]),
    ],
    medicalThermometer: [
      {
        terms: { thickness: cover, travel: -1 },
        minimum: 0,
        reason: "The risen key stays in the hole of the cover.",
      },
      {
        terms: { width: plate.width, buttonSize: scale(-1, keyhole) },
        minimum: 0,
        reason: "The key fits the case's cover.",
      },
      {
        terms: { buttonSize: subtract(keyhole, 1) },
        minimum: 0,
        reason: "The button passes through its hole.",
      },
      {
        terms: { thickness: subtract(cover, screen.thickness) },
        minimum: 0,
        reason: "The screen fits within the cover depth.",
      },
      {
        terms: { width: scale(window.width, subtract(1, screen.fill)) },
        minimum: 0,
        reason: "The screen fits inside the window.",
      },
      {
        terms: {
          length: subtract(subtract(window.along, scale(0.5, window.length)), key),
          buttonSize: scale(-0.5, keyhole),
        },
        minimum: 0,
        reason: "The key lies beside the display.",
      },
      {
        terms: { probeLength: 1, length: scale(-1, nose.length) },
        minimum: 0,
        reason: "The probe reaches beyond the nose.",
      },
      {
        terms: { thickness: nose.root, probeDiameter: scale(-1, nose.tip) },
        minimum: 0,
        reason: "The nose narrows to the probe.",
      },
      {
        terms: { thickness: subtract(axis, scale(0.5, nose.root)) },
        minimum: 0,
        reason: "The nose stays above the bottom of the case.",
      },
      {
        terms: { length: add(scale(0.5, plate.length), key), buttonSize: scale(-0.5, keyhole) },
        minimum: 0,
        open: "minimum",
        reason: "The keyhole leaves material at the back of the cover.",
      },
      {
        terms: { length: subtract(scale(0.5, subtract(plate.length, window.length)), window.along) },
        minimum: 0,
        open: "minimum",
        reason: "The display window ends before the front of the cover.",
      },
      {
        terms: { width: subtract(plate.width, window.width) },
        minimum: 0,
        open: "minimum",
        reason: "The cover surrounds both sides of the window.",
      },
      {
        terms: { length: subtract(add(0.5, grip.along), scale(0.5, grip.length)) },
        minimum: 0,
        reason: "The grip starts on the case.",
      },
      {
        terms: { length: subtract(subtract(0.5, grip.along), scale(0.5, grip.length)) },
        minimum: 0,
        reason: "The grip ends before the probe.",
      },
    ],
    bandageRoll: [
      {
        terms: { diameter: 1, coreDiameter: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The cloth winds round the core.",
      },
      {
        terms: { tailLength: 1, diameter: subtract(-0.5, under) },
        minimum: 0,
        reason: "The tail reaches out from under the roll.",
      },
      {
        terms: { diameter: under },
        minimum: 0,
        reason: "The tail starts at or behind the line supporting the roll.",
      },
    ],
    stretcher: [
      {
        // The poles run along the canvas's two edges.
        terms: { width: 1, poleDiameter: -1 },
        minimum: 0,
        reason: "The poles lie apart beside the canvas.",
      },
      {
        terms: { poleDiameter: 0.5, thickness: -1 },
        minimum: 0,
        reason: "The canvas is thinner than its poles.",
      },
      {
        terms: { handleLength: subtract(1, stretcher.gripLength) },
        minimum: 0,
        reason: "Each grip fits on the exposed handle beyond the canvas.",
      },
      {
        terms: { poleDiameter: subtract(stretcher.grip, 1) },
        minimum: 0,
        open: "minimum",
        reason: "The grip has a wall around the pole.",
      },
      {
        terms: { footHeight: 1, poleDiameter: scale(0.5, subtract(1, stretcher.grip)) },
        minimum: 0,
        reason: "The grips clear the floor when the feet are planted.",
      },
      {
        terms: { footHeight: 1, thickness: -1 },
        minimum: 0,
        reason: "The pole sleeves clear the floor when the feet are planted.",
      },
      canvasClearance(params.kind === "stretcher" && params.sheet === undefined && params.sag !== undefined),
    ],
  };
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeClinicalMedical.Kind>(
    "clinicalMedical", CLINICAL_UNITS, kinds, selected, fixed ?? {}, seed, fits[selected],
  );
  if (params.kind !== "stretcher") return draw;
  return {
    ...draw,
    choices: {
      ...draw.choices,
      canvas: {
        value: params.sheet === undefined ? "prescribed" : "sheet",
        options: {
          sheet: {},
          prescribed: {
            limits: {
              sag: {
                minimum: 0, maximum: null, unit: "m",
                source: "The prescribed drop of the loaded canvas is downward.",
              },
            },
          },
        },
      },
    },
  };
}
