import type { IAutoMovieHumanLoftAperture, IAutoMovieHumanMouthArch, IAutoMovieHumanMouthConstruction, IAutoMovieHumanOralAnatomy, IAutoMovieHumanOralCavitySection, IAutoMovieHumanTongueRest, IAutoMovieHumanToothPlacement } from "@automovie/interface";
import { HUMAN_MOUTH_CLOSED } from "./HUMAN_MOUTH_CLOSED";
import { HUMAN_MOUTH_PITCH } from "./HUMAN_MOUTH_PITCH";
import { HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE";
import { HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_LIP_THICKNESS } from "../mouth-prior/HUMAN_MOUTH_PRIOR_LIP_THICKNESS";
import { HUMAN_MOUTH_PRIOR_LOWER } from "../mouth-prior/HUMAN_MOUTH_PRIOR_LOWER";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT } from "../mouth-prior/HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT";
import { HUMAN_MOUTH_PRIOR_OVERBITE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_OVERBITE";
import { HUMAN_MOUTH_PRIOR_OVERJET } from "../mouth-prior/HUMAN_MOUTH_PRIOR_OVERJET";
import { HUMAN_MOUTH_PRIOR_PALATE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_PALATE";
import { HUMAN_MOUTH_PRIOR_UPPER } from "../mouth-prior/HUMAN_MOUTH_PRIOR_UPPER";
import { HUMAN_MOUTH_SAMPLES } from "./HUMAN_MOUTH_SAMPLES";
import { humanMouthArch } from "../mouth-arch/humanMouthArch";
import { humanMouthArchPlace } from "../mouth-arch/humanMouthArchPlace";
import { humanMouthContactAt } from "./humanMouthContactAt";


/** Place the mouth from the head. */
export function humanMouthCreate(
  inputs: IAutoMovieHumanMouthConstruction.IInputs,
): IAutoMovieHumanMouthConstruction.IOutput {
  const contact: number[] = Array.from(
    { length: HUMAN_MOUTH_SAMPLES + 1 },
    (_: unknown, i: number): number => inputs.contact(i / HUMAN_MOUTH_SAMPLES),
  );
  const front: number = inputs.front(inputs.stomion, 0);
  const labrale: number = inputs.front(inputs.stomion + inputs.upper / 2, 0);

  // The upper incisors' labial faces stand the lip's thickness behind its
  // front, their edges the rest display below it.
  const share: number = (1 + Math.max(-1, Math.min(1, inputs.sex))) / 2;
  const display: number =
    HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE +
    share * (HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE - HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE);
  const cant: number = Math.tan(
    (HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT * Math.PI) / 180,
  );
  const labial: number = labrale - HUMAN_MOUTH_PRIOR_LIP_THICKNESS;
  const edge: [number, number] = [labial, inputs.stomion - display];

  // The cusp line runs a quarter of each crown's depth inside its labial or
  // buccal face; the upper's passes through the central incisors' edges.
  const upperArch: IAutoMovieHumanMouthArch.IArch =
    humanMouthArch(HUMAN_MOUTH_PRIOR_UPPER);
  const start: number = labial - HUMAN_MOUTH_PRIOR_UPPER[0]!.depth / 4;
  const teeth: IAutoMovieHumanToothPlacement[] = [
    ...humanMouthArchPlace(
      HUMAN_MOUTH_PRIOR_UPPER,
      upperArch,
      0,
      start,
      edge,
      cant,
      "upper",
    ),
    ...humanMouthArchPlace(
      HUMAN_MOUTH_PRIOR_LOWER,
      upperArch,
      HUMAN_MOUTH_PRIOR_OVERJET,
      start,
      edge,
      cant,
      "lower",
    ),
  ];

  // The front wall wraps the canines' outer faces and the gums over the
  // incisors' necks; the molar section wraps the first molars and rises to
  // the palate's vault.
  function at(
    jaw: string,
    side: string,
    tooth: string,
  ): IAutoMovieHumanToothPlacement {
    return teeth.find(
      (t: IAutoMovieHumanToothPlacement): boolean =>
        t.name === `${jaw}.${side}.${tooth}`,
    )!;
  }
  const canine: IAutoMovieHumanToothPlacement = at("upper", "left", "canine");
  const molar: IAutoMovieHumanToothPlacement = at(
    "upper",
    "left",
    "firstMolar",
  );
  const lowerMolar: IAutoMovieHumanToothPlacement = at(
    "lower",
    "left",
    "firstMolar",
  );
  const lowerIncisor: IAutoMovieHumanToothPlacement = at(
    "lower",
    "left",
    "centralIncisor",
  );
  const upperIncisor: IAutoMovieHumanToothPlacement = at(
    "upper",
    "left",
    "centralIncisor",
  );
  function outer(t: IAutoMovieHumanToothPlacement): number {
    return t.neck[2] + (t.out[2] * t.crown.depth) / 2;
  }
  const upperReach: number =
    HUMAN_MOUTH_PRIOR_UPPER[0]!.height + HUMAN_MOUTH_PRIOR_GINGIVA + HUMAN_MOUTH_PRIOR_MUCOSA;
  const lowerReach: number =
    HUMAN_MOUTH_PRIOR_LOWER[0]!.height - HUMAN_MOUTH_PRIOR_OVERBITE + HUMAN_MOUTH_PRIOR_GINGIVA + HUMAN_MOUTH_PRIOR_MUCOSA;
  const centre: number = edge[1] + HUMAN_MOUTH_PRIOR_OVERBITE / 2;
  const vestibuleX: number = labial + HUMAN_MOUTH_PRIOR_MUCOSA;
  const vestibuleWidth: number = outer(canine) + HUMAN_MOUTH_PRIOR_MUCOSA;
  const vestibule: IAutoMovieHumanOralCavitySection = {
    x: vestibuleX,
    y: centre,
    width: vestibuleWidth,
    up: upperReach,
    down: lowerReach,
    sweep: vestibuleX - (canine.neck[0] + HUMAN_MOUTH_PRIOR_MUCOSA),
  };
  const molarY: number = centre + cant * (edge[0] - molar.neck[0]);
  const floor: number = (inputs.stomion - inputs.menton) / 2;
  const molars: IAutoMovieHumanOralCavitySection = {
    x: molar.neck[0],
    y: molarY,
    width: outer(molar) + HUMAN_MOUTH_PRIOR_MUCOSA,
    up: HUMAN_MOUTH_PRIOR_UPPER[5]!.height + HUMAN_MOUTH_PRIOR_PALATE + HUMAN_MOUTH_PRIOR_MUCOSA,
    down: floor,
    sweep: 0,
  };
  const pharynx: [number, number] = [
    inputs.gonion,
    molarY + cant * (molar.neck[0] - inputs.gonion) - floor / 2,
  ];

  // The tongue rests behind the lower incisors and fills the floor inside the
  // lower arch, its dorsum under the palate.
  const lingual: number =
    lowerMolar.neck[2] - (lowerMolar.out[2] * lowerMolar.crown.depth) / 2;
  const lowerEdge: number = lowerIncisor.neck[1] + lowerIncisor.crown.height;
  const tongue: IAutoMovieHumanTongueRest = {
    tip: lowerIncisor.neck[0] - lowerIncisor.crown.depth / 2 - HUMAN_MOUTH_PRIOR_MUCOSA,
    back: pharynx[0] + HUMAN_MOUTH_PRIOR_MUCOSA,
    tipTop: lowerEdge - HUMAN_MOUTH_PRIOR_MUCOSA,
    // At rest the dorsum lies just under the palate, a lining's thickness
    // on each.
    dorsum: molarY + molars.up - 3 * HUMAN_MOUTH_PRIOR_MUCOSA,
    floor: molarY - floor + HUMAN_MOUTH_PRIOR_MUCOSA,
    width: lingual - HUMAN_MOUTH_PRIOR_MUCOSA / 2,
    molars: lowerMolar.neck[0],
  };
  // The oropharynx holds the tongue's base: its section is the tongue's at
  // the back with a lining's thickness all round, so the lining that closes
  // behind it never passes through the tongue. A lining drawn to one point
  // at the pharynx cut through a third of the resting tongue.
  const occlusalBack: number = molarY + cant * (molar.neck[0] - pharynx[0]);
  const oropharynx: IAutoMovieHumanOralCavitySection = {
    x: pharynx[0],
    y: occlusalBack,
    width: tongue.width + 2 * HUMAN_MOUTH_PRIOR_MUCOSA,
    up: (tongue.dorsum + tongue.floor) / 2 - occlusalBack + 2 * HUMAN_MOUTH_PRIOR_MUCOSA,
    down: occlusalBack - tongue.floor + 2 * HUMAN_MOUTH_PRIOR_MUCOSA,
    sweep: 0,
  };
  const mouth: IAutoMovieHumanOralAnatomy = {
    stomion: inputs.stomion,
    width: inputs.width,
    upper: inputs.upper,
    lower: inputs.lower,
    subnasale: inputs.subnasale,
    menton: inputs.menton,
    contact,
    slit: HUMAN_MOUTH_PITCH,
    front,
    teeth,
    edge,
    cant,
    vestibule,
    molars,
    oropharynx,
    pharynx: [pharynx[0] - 2 * HUMAN_MOUTH_PRIOR_MUCOSA, occlusalBack],
    ridge: [
      upperIncisor.neck[0] - upperIncisor.crown.depth,
      upperIncisor.neck[1] - HUMAN_MOUTH_PRIOR_MUCOSA,
    ],
    palate: [
      molar.neck[0],
      molars.y + molars.up - HUMAN_MOUTH_PRIOR_MUCOSA,
    ],
    tongue,
  };
  return { mouth, aperture: aperture(mouth, inputs) };
}

/**
 * The slit as a Fourier margin facing forward: a stadium about the contact
 * line, as tall as the slit from end to end and closed by half circles at
 * the cheilia, walked by its length. An ellipse thinned toward the cheilia
 * below one station's height, and there the skin's edges stepped over it
 * whole: on f2 the skin bridged it 6 mm from each corner and the rim fell
 * into three loops. The stadium's curvature jumps only where its circles
 * meet its sides, so the series converges as the cube of its order.
 */
function aperture(
  mouth: IAutoMovieHumanOralAnatomy,
  inputs: IAutoMovieHumanMouthConstruction.IInputs,
): IAutoMovieHumanLoftAperture {
  const count: number = 4 * ORDER;
  const g: number = mouth.slit;
  const straight: number = mouth.width - g;
  const length: number = 4 * straight + 2 * Math.PI * g;
  const points: [number, number, number][] = Array.from(
    { length: count },
    (_: unknown, i: number): [number, number, number] => {
      // From the left cheilion up, along the upper side, round the right
      // cheilion and back along the lower side.
      let s: number = (length * i) / count;
      let z: number;
      let up: number;
      function arc(centre: number, from: number): void {
        const phi: number = from + s / g;
        z = centre + g * Math.cos(phi);
        up = g * Math.sin(phi);
      }
      if (s < (Math.PI / 2) * g) arc(straight, 0);
      else if ((s -= (Math.PI / 2) * g) < 2 * straight) {
        z = straight - s;
        up = g;
      } else if ((s -= 2 * straight) < Math.PI * g)
        arc(-straight, Math.PI / 2);
      else if ((s -= Math.PI * g) < 2 * straight) {
        z = -straight + s;
        up = -g;
      } else {
        s -= 2 * straight;
        arc(straight, (3 * Math.PI) / 2);
      }
      const y: number = humanMouthContactAt(mouth, z!) + up!;
      return [inputs.front(y, z!), y, z!];
    },
  );
  const coefficients: number[] = [0, 1, 2].flatMap((c: number): number[] => {
    const out: number[] = [
      points.reduce(
        (v: number, p: [number, number, number]): number => v + p[c]!,
        0,
      ) / count,
    ];
    for (let k: number = 1; k <= ORDER; k++) {
      let a: number = 0;
      let b: number = 0;
      points.forEach((p: [number, number, number], i: number): void => {
        const t: number = (2 * Math.PI * k * i) / count;
        a += (2 * p[c]! * Math.cos(t)) / count;
        b += (2 * p[c]! * Math.sin(t)) / count;
      });
      out.push(a, b);
    }
    return out;
  });
  return {
    name: "mouth",
    order: ORDER,
    coefficients,
    forward: [1, 0, 0],
    depth: DEPTH,
    // The lips meet at rest: the rim the slit leaves closes on the contact
    // line, its two sides a hair apart by place for the jaw's binding.
    seam: { contact: mouth.contact, width: mouth.width, closed: HUMAN_MOUTH_CLOSED },
  };
}

/**
 * Highest harmonic of the slit's margin.
 */
const ORDER: number = 128;

/**
 * Depth tolerance of the slit's inside test, mm.
 */
const DEPTH: number = 3;
