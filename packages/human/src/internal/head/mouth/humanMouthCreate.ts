import type {
  IAutoMovieHumanLoftAperture,
  IAutoMovieHumanMouthArch,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanOralCavitySection,
  IAutoMovieHumanTongueRest,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { smoothstep5 } from "../../skin-rig/smoothstep5";
import { humanMouthArch } from "../mouth-arch/humanMouthArch";
import { humanMouthArchPlace } from "../mouth-arch/humanMouthArchPlace";
import type { IHumanMouthConstructionParams } from "../mouth-construction/IHumanMouthConstructionParams";
import type { IHumanTongueSupportQuery } from "../mouth-construction/IHumanTongueSupportQuery";
import { humanBiteClearance } from "../mouth-construction/humanBiteClearance";
import { humanMouthCrownLabialSupport } from "../mouth-construction/humanMouthCrownLabialSupport";
import { humanMouthCrownLingualBounds } from "../mouth-construction/humanMouthCrownLingualBounds";
import { humanMouthLingualCurve } from "../mouth-construction/humanMouthLingualCurve";
import { humanOralDome } from "../mouth-construction/humanOralDome";
import { humanTongueOutline } from "../mouth-construction/humanTongueOutline";
import { humanToothLabialProfile } from "../mouth-construction/humanToothLabialProfile";
import { HUMAN_MOUTH_PRIOR_CAVITY } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CAVITY";
import { HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE";
import { HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_LIP_THICKNESS } from "../mouth-prior/HUMAN_MOUTH_PRIOR_LIP_THICKNESS";
import { HUMAN_MOUTH_PRIOR_LOWER } from "../mouth-prior/HUMAN_MOUTH_PRIOR_LOWER";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT } from "../mouth-prior/HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT";
import { HUMAN_MOUTH_PRIOR_OVERBITE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_OVERBITE";
import { HUMAN_MOUTH_PRIOR_OVERJET } from "../mouth-prior/HUMAN_MOUTH_PRIOR_OVERJET";
import { HUMAN_MOUTH_PRIOR_SAC } from "../mouth-prior/HUMAN_MOUTH_PRIOR_SAC";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import { HUMAN_MOUTH_PRIOR_UPPER } from "../mouth-prior/HUMAN_MOUTH_PRIOR_UPPER";
import type { IHumanMouthSacLaw } from "../mouth-prior/IHumanMouthSacLaw";
import { HUMAN_MOUTH_CLOSED } from "./HUMAN_MOUTH_CLOSED";
import { HUMAN_MOUTH_PITCH } from "./HUMAN_MOUTH_PITCH";
import { HUMAN_MOUTH_SAMPLES } from "./HUMAN_MOUTH_SAMPLES";
import { humanMouthContactAt } from "./humanMouthContactAt";

/** Place the mouth from the head, eagerly computing both oral anatomy and fissure aperture. */
export function humanMouthCreate(
  inputs: IAutoMovieHumanMouthConstruction.IInputs,
): IAutoMovieHumanMouthConstruction.IOutput;

/**
 * Internal demand-only path for callers that consume only the oral anatomy
 * (`mouth`) and never read the 512-sample Fourier slit `aperture`.
 */
export function humanMouthCreate(
  inputs: IAutoMovieHumanMouthConstruction.IInputs,
  options: { readonly aperture: false },
): { readonly mouth: IAutoMovieHumanOralAnatomy };

/** Place the mouth from the head, skipping the Fourier aperture only when explicitly disabled. */
export function humanMouthCreate(
  inputs: IAutoMovieHumanMouthConstruction.IInputs,
  options?: { readonly aperture?: boolean; readonly sac?: IHumanMouthConstructionParams["sac"] },
):
  | IAutoMovieHumanMouthConstruction.IOutput
  | { readonly mouth: IAutoMovieHumanOralAnatomy };

export function humanMouthCreate(
  inputs: IAutoMovieHumanMouthConstruction.IInputs,
  options?: { readonly aperture?: boolean; readonly sac?: IHumanMouthConstructionParams["sac"] },
):
  | IAutoMovieHumanMouthConstruction.IOutput
  | { readonly mouth: IAutoMovieHumanOralAnatomy } {
  const contact: number[] = Array.from(
    { length: HUMAN_MOUTH_SAMPLES + 1 },
    (_: unknown, i: number): number => inputs.contact(i / HUMAN_MOUTH_SAMPLES),
  );
  const front: number = inputs.front(inputs.stomion, 0);
  const labrale: number = inputs.front(inputs.stomion + inputs.upper, 0);

  // The upper central incisors' labial faces stand the lip's thickness behind
  // the labrale, the vermilion border's front (Holdaway), read on their
  // crowns as built (`humanToothLabialProfile`) at its height within them,
  // and their edges the rest display below the stomion.
  const share: number = (1 + Math.max(-1, Math.min(1, inputs.sex))) / 2;
  const display: number =
    HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE +
    share * (HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE -
      HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE);
  const cant: number = Math.tan(
    (HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT * Math.PI) / 180,
  );
  const labial: number = labrale - HUMAN_MOUTH_PRIOR_LIP_THICKNESS;
  const tip: number = inputs.stomion - display;

  // The arch runs through the crowns' contacts, and the occlusal plane through
  // the upper central incisors' edges. Placed with the arch's front at zero and
  // the plane through their own edge, they give their edge's and face's places
  // on it; the face at the labrale's height fixes the arch's front.
  const upperArch: IAutoMovieHumanMouthArch.IArch =
    humanMouthArch(HUMAN_MOUTH_PRIOR_UPPER);
  function central(at: number): IAutoMovieHumanToothPlacement {
    return humanMouthArchPlace(
      HUMAN_MOUTH_PRIOR_UPPER.slice(0, 1),
      upperArch,
      0,
      0,
      [at, tip],
      cant,
      "upper",
    )[0]!;
  }
  const probe: IAutoMovieHumanToothPlacement = central(0);
  const offset: number = probe.neck[0] + probe.axis[0] * probe.crown.height;
  const profile: [number, number][] = humanToothLabialProfile(central(offset));
  const height: number = Math.max(
    profile.at(-1)![1],
    Math.min(profile[0]![1], inputs.stomion + inputs.upper),
  );
  let k: number = 0;
  while (k + 2 < profile.length && profile[k + 1]![1] > height) ++k;
  const [x0, y0]: [number, number] = profile[k]!;
  const [x1, y1]: [number, number] = profile[k + 1]!;
  let start: number = labial - (x0 + ((x1 - x0) * (height - y0)) / (y1 - y0));
  const edge: [number, number] = [start + offset, tip];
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

  const drop: number = humanBiteClearance(teeth);
  for (const tooth of teeth) if (tooth.jaw === "lower") tooth.neck[1] -= drop;
  const overlap: number = HUMAN_MOUTH_PRIOR_OVERBITE - drop;

  // The wall wraps the canines, the central crowns and the attached gum.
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
  const canine: IAutoMovieHumanToothPlacement = at("upper", "right", "canine");
  const lowerMolar: IAutoMovieHumanToothPlacement = at(
    "lower",
    "right",
    "firstMolar",
  );
  const lowerIncisor: IAutoMovieHumanToothPlacement = at(
    "lower",
    "right",
    "centralIncisor",
  );
  const upperIncisor: IAutoMovieHumanToothPlacement = at(
    "upper",
    "right",
    "centralIncisor",
  );
  function outer(t: IAutoMovieHumanToothPlacement): number {
    return t.neck[2] + (t.out[2] * t.crown.depth) / 2;
  }
  const upperReach: number =
    HUMAN_MOUTH_PRIOR_UPPER[0]!.height +
      HUMAN_MOUTH_PRIOR_GINGIVA +
      HUMAN_MOUTH_PRIOR_MUCOSA;
  const centre: number = edge[1] + overlap / 2;
  // The lower cover shares the placed jaw landmark with the teeth as in
  // VocalTractLab (backend df30392f, VocalTract.cpp L576-L751). The neck
  // already includes the crown tilt, occlusal cant and bite clearance.
  // Turn at the gum cover. humanOralSac adds the floor's mucosa below it.
  const lowerReach: number =
    centre - lowerIncisor.neck[1] +
      HUMAN_MOUTH_PRIOR_GINGIVA +
      HUMAN_MOUTH_PRIOR_MUCOSA / 2;
  if (options?.sac !== undefined) {
    // The upper lip fixes the nominal arch. A recessed chin can leave
    // less than one mucosa between the lower dome and the outer wall.
    // Invert the loft's parabola at each height below the lower lip.
    // Translate the paired arches together before fitting the vestibule,
    // palate and tongue. The bite and relative tooth positions are fixed.
    const { stepMm, domeClearanceMm } = options.sac;
    if (!(Number.isFinite(stepMm) &&
      stepMm > 0))
      throw new Error("Invalid sac step");
    const { top, middle, lowerFornix, reachDown } = humanOralDome(
      upperIncisor,
      lowerIncisor,
      centre,
      upperReach,
      lowerReach,
      domeClearanceMm,
    );
    const end: number = Math.min(middle, inputs.stomion - inputs.lower);
    const rows: number = Math.ceil((end - lowerFornix) / stepMm);
    if (!Number.isSafeInteger(rows) || rows >= 0xffff_ffff)
      throw new RangeError("Invalid vestibular section count");
    let setback: number = 0;
    for (let i: number = 0; rows > 0 && i <= rows; ++i) {
      const y: number = lowerFornix + (end - lowerFornix) * (i / rows);
      const share: number = (middle - y) / (middle - lowerFornix);
      const lining: number = top - reachDown * share * share;
      const wall: number = inputs.front(y, 0);
      if (!Number.isFinite(wall)) throw new Error("Invalid lower lip surface");
      setback = Math.max(setback, lining + HUMAN_MOUTH_PRIOR_MUCOSA - wall);
    }
    if (setback > 0) {
      start -= setback;
      edge[0] -= setback;
      for (const tooth of teeth) tooth.neck[0] -= setback;
    }
  }
  // Fit the vestibule's parabola through the central incisor's clearance.
  // The gum extends outward from each neck by a crown half-depth and
  // half a mucosa (humanGingiva). Read both coordinates there: its labial
  // face stands farther to the side than its neck, where the rail has
  // already swept back. Limit the sweep by each anterior tooth's gum.
  const vestibuleWidth: number = outer(canine) + HUMAN_MOUTH_PRIOR_MUCOSA;
  function gum(t: IAutoMovieHumanToothPlacement): [number, number] {
    const d: number = (t.crown.depth + HUMAN_MOUTH_PRIOR_MUCOSA) / 2;
    const z: number = t.neck[2] + t.out[2] * d;
    return [t.neck[0] + t.out[0] * d, (z / vestibuleWidth) ** 2];
  }
  const [labialGum, shareSquared] = gum(upperIncisor);
  const reach: number = Math.max(
    labialGum,
    ...profile.map(([x]: [number, number]): number => start + x),
  ) + HUMAN_MOUTH_PRIOR_MUCOSA;
  let sweep: number = Infinity;
  for (const tooth of [at("upper", "right", "lateralIncisor"), canine]) {
    const [x, q] = gum(tooth);
    sweep =
      Math.min(sweep, (reach - x - HUMAN_MOUTH_PRIOR_MUCOSA) / (q - shareSquared));
    for (const [lx, lz] of humanMouthCrownLabialSupport(tooth)) {
      const lq: number = (lz / vestibuleWidth) ** 2;
      if (lq > shareSquared)
        sweep = Math.min(
          sweep,
          (reach - lx - HUMAN_MOUTH_PRIOR_MUCOSA) / (lq - shareSquared),
        );
    }
  }
  const vestibuleX: number = reach + sweep * shareSquared;
  const vestibule: IAutoMovieHumanOralCavitySection = {
    x: vestibuleX,
    y: centre,
    width: vestibuleWidth,
    up: upperReach,
    down: lowerReach,
    sweep,
  };
  // Behind the vestibule the lining and the tongue stand by MetaHuman's
  // shares of the face below the lips: the lining's sections, each centred
  // between its roof and floor, and its back pole's depth at its last
  // section's centre (HUMAN_MOUTH_PRIOR_SAC), and the tongue's heights
  // (HUMAN_MOUTH_PRIOR_CAVITY).
  const face: number = inputs.stomion - inputs.menton[1];
  const sac: IHumanMouthSacLaw = HUMAN_MOUTH_PRIOR_SAC;
  const cavity: IAutoMovieHumanOralCavitySection[] = sac.depth.map(
    (depth: number, i: number): IAutoMovieHumanOralCavitySection => {
      const half: number = ((sac.roof[i]! - sac.floor[i]!) * face) / 2;
      return {
        x: front - depth * face,
        y: inputs.stomion + ((sac.roof[i]! + sac.floor[i]!) * face) / 2,
        width: sac.width[i]! * face,
        up: half,
        down: half,
        sweep: 0,
      };
    },
  );
  const vault: IAutoMovieHumanOralCavitySection = cavity.reduce(
    (
      best: IAutoMovieHumanOralCavitySection,
      section: IAutoMovieHumanOralCavitySection,
    ): IAutoMovieHumanOralCavitySection =>
      section.y + section.up > best.y + best.up ? section : best,
  );

  // The tongue rests inside the lower arch, on its floor and clear of the
  // palate, as MetaHuman's does at its neutral: its tip stands a mucosa behind
  // the central incisors' lingual faces (`humanMouthLingualCurve`), and each
  // held section's half width is bounded in closed form by the least lingual
  // support of all overlapping crowns' bracketing held rows
  // (`humanMouthCrownLingualBounds`).
  const lingualCurve: [number, number][] = humanMouthLingualCurve(teeth);
  const lowerEdge: number = lowerIncisor.neck[1] +
    lowerIncisor.axis[1] * lowerIncisor.crown.height;
  const tongueBack: number = inputs.gonion + HUMAN_MOUTH_PRIOR_MUCOSA;
  const tongueTipTop: number = lowerEdge - HUMAN_MOUTH_PRIOR_MUCOSA;
  const tongueTip: number = lingualCurve.at(-1)![0] - HUMAN_MOUTH_PRIOR_MUCOSA;
  const tongueDorsum: number = inputs.stomion +
    HUMAN_MOUTH_PRIOR_CAVITY.tongueDorsum * face;
  const tongueFloor: number = inputs.stomion -
    HUMAN_MOUTH_PRIOR_CAVITY.tongueFloor * face;
  const tongueMolars: number = lowerMolar.neck[0];
  const tongueLen: number = tongueTip - tongueBack;
  const tongueHeight: number = tongueDorsum - tongueFloor;
  const tongueLaw = HUMAN_MOUTH_PRIOR_TONGUE;
  const tongueTop = humanTongueOutline(
    tongueLaw.outline,
    tongueLaw.tip,
    tongueLen / tongueHeight,
  );
  const tongueBlade: number = tongueTip - tongueMolars;
  const tongueTipH: number = tongueTipTop - tongueFloor;
  const tongueNeutral: number = tongueLaw.tip * tongueHeight;
  const tongueRise: number = tongueTipH - tongueNeutral;
  const tongueRaised: boolean = tongueRise > 0;
  const tongueRegistered: number = tongueRaised ? tongueNeutral : tongueTipH;
  const tongueStations: number[] = tongueLaw.shares.map(
    (share: number): number => tongueBack + share * tongueLen,
  );
  const supportQueries: IHumanTongueSupportQuery[] = tongueLaw.shares.map(
    (share: number, i: number): IHumanTongueSupportQuery => {
      const x: number = tongueStations[i]!;
      const level: number = tongueLaw.centre[i]! * tongueHeight;
      const adjusted: number = level + tongueRise * smoothstep5((x - tongueMolars) / tongueBlade);
      const dxBack: number = i > 0 ? (x - tongueStations[i - 1]!) / 2 : 0;
      const dxFront: number =
        i + 1 < tongueStations.length ? (tongueStations[i + 1]! - x) / 2 : (tongueTip - x) / 2;
      return {
        x,
        dxBack,
        dxFront,
        centre: tongueFloor + adjusted,
        up: tongueTop(share) * tongueHeight - level,
        down: (tongueRaised ? level : adjusted) - tongueLaw.bottom[i]! * tongueRegistered,
        shoulderUp: tongueLaw.shoulderUp[i]!,
        shoulderDown: tongueLaw.shoulderDown[i]!,
      };
    },
  );
  const supportBounds: number[] = humanMouthCrownLingualBounds(
    teeth,
    supportQueries,
  );
  const lingualAt = (x: number): number => {
    const first: [number, number] = lingualCurve[0]!;
    const last: [number, number] = lingualCurve.at(-1)!;
    if (x <= first[0]) return first[1];
    if (x >= last[0]) return last[1];
    let k: number = 0;
    while (k + 2 < lingualCurve.length && lingualCurve[k + 1]![0] < x) ++k;
    const [x0, z0]: [number, number] = lingualCurve[k]!;
    const [x1, z1]: [number, number] = lingualCurve[k + 1]!;
    return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
  };
  const margin: [number, number][] = [];
  const firstLingual: [number, number] = lingualCurve[0]!;
  if (tongueStations.every(
    (x: number): boolean => x > firstLingual[0] || !Number.isFinite(supportBounds[tongueStations.indexOf(x)]!),
  )) {
    margin.push([firstLingual[0], firstLingual[1]]);
  }
  for (let i: number = 0; i < tongueStations.length; ++i) {
    const x: number = tongueStations[i]!;
    const crownBound: number = supportBounds[i]!;
    const inArch: boolean = x >= firstLingual[0] &&
      x <= lingualCurve.at(-1)![0];
    const bound: number = inArch
      ? Math.min(crownBound, lingualAt(x))
      : crownBound;
    if (Number.isFinite(bound) && bound > tongueLaw.clearance) {
      if (margin.length === 0 || x > margin.at(-1)![0] + 1e-6)
        margin.push([x, bound]);
      else if (Math.abs(x - margin.at(-1)![0]) <= 1e-6)
        margin[margin.length - 1]![1] = Math.min(margin.at(-1)![1], bound);
    }
  }
  const tongue: IAutoMovieHumanTongueRest = {
    tip: tongueTip,
    back: tongueBack,
    tipTop: tongueTipTop,
    dorsum: tongueDorsum,
    floor: tongueFloor,
    margin: margin.length >= 2 ? margin : lingualCurve,
    molars: tongueMolars,
  };
  const mouth: IAutoMovieHumanOralAnatomy = {
    stomion: inputs.stomion,
    width: inputs.width,
    upper: inputs.upper,
    lower: inputs.lower,
    subnasale: inputs.subnasale,
    menton: [inputs.menton[0], inputs.menton[1]],
    cervical: [inputs.cervical[0], inputs.cervical[1]],
    contact,
    slit: HUMAN_MOUTH_PITCH,
    front,
    teeth,
    edge,
    cant,
    jaw: [inputs.jaw[0], inputs.jaw[1]],
    vestibule,
    cavity,
    pharynx: [front - sac.back * face, cavity.at(-1)!.y],
    ridge: [
      upperIncisor.neck[0] - upperIncisor.crown.depth,
      upperIncisor.neck[1] - HUMAN_MOUTH_PRIOR_MUCOSA,
    ],
    palate: [vault.x, vault.y + vault.up],
    tongue,
  };
  if (options?.aperture === false) return { mouth };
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
      // From the right (+Z) cheilion up, along the upper side, round the
      // left cheilion and back along the lower side.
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
      } else if ((s -= 2 * straight) < Math.PI * g) arc(-straight, Math.PI / 2);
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
