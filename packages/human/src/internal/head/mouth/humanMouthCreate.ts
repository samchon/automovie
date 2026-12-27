import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanOralCavitySection,
  IAutoMovieHumanTongueRest,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { prepareHumanFeatures } from "../../profile-loft/face/prepareHumanFeatures";
import type { IHumanMouthConstruction } from "../IHumanMouthConstruction";
import type { IHumanTongueSupportQuery } from "../mouth-construction/IHumanTongueSupportQuery";
import { findHumanArchTurns } from "../mouth-construction/findHumanArchTurns";
import { foldHumanArch } from "../mouth-construction/foldHumanArch";
import { humanCrownReach } from "../mouth-construction/humanCrownReach";
import { humanMouthCrownLabialSupport } from "../mouth-construction/humanMouthCrownLabialSupport";
import { humanMouthCrownLingualBounds } from "../mouth-construction/humanMouthCrownLingualBounds";
import { humanMouthLingualCurve } from "../mouth-construction/humanMouthLingualCurve";
import { humanOralCavity } from "../mouth-construction/humanOralCavity";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import type { IHumanMouthTongueLaw } from "../mouth-prior/IHumanMouthTongueLaw";
import { humanMouthAccuracy } from "./humanMouthAccuracy";
import { placeHumanMouthTeeth } from "./placeHumanMouthTeeth";
import { sampleHumanMouthContact } from "./sampleHumanMouthContact";

/**
 * Place the mouth's teeth, lining and tongue from the head.
 *
 * @param notes Takes an entry for each piece that does not fit. It is placed all
 *   the same.
 */
export function humanMouthCreate(
  inputs: IHumanMouthConstruction.IInputs,
  notes: IAutoMovieConstructionDiagnostic[] = [],
  features?: ReturnType<typeof prepareHumanFeatures>,
): IHumanMouthConstruction.IOutput {
  const accuracy: number = humanMouthAccuracy(inputs.accuracy);
  const contact: number[] = sampleHumanMouthContact(inputs.contact, accuracy, (
    distance,
  ) => {
    notes.push({
      node: "mouth.contact",
      contract: "the lip contact line within the skin's accuracy",
      detail: `The greatest remaining midpoint error is ${distance} mm, above ${accuracy} mm.`,
    });
  });
  const front: number = inputs.front(inputs.stomion, 0);
  const labrale: number = inputs.front(inputs.stomion + inputs.upper, 0);

  // The upper central incisors' labial faces stand the lip's thickness behind
  // the labrale, the vermilion border's front (Holdaway), read on their
  // crowns as built (`humanToothLabialProfile`) at its height within them,
  // and their edges the rest display below the stomion.
  const { dentition, cant, edge, teeth, drop, profile, start } = placeHumanMouthTeeth(
    {
      ...(inputs.dentition ? { dentition: inputs.dentition } : {}),
      sex: inputs.sex,
      accuracy,
      stomion: inputs.stomion,
      labrale,
      upper: inputs.upper,
    },
    notes,
  );
  const overlap: number = dentition.overbite - drop;
  if (inputs.dentition?.overbite !== undefined && drop >= SHOWN) notes.push({
    node: "mouth.teeth",
    contract: "the overbite that was asked for",
    detail: `The crowns would run into each other, so the lower teeth stand ${drop.toFixed(2)} mm lower and overlap the upper ones by ${overlap.toFixed(2)} mm and not ${dentition.overbite.toFixed(2)} mm.`,
  });

  // The wall wraps the front teeth and the attached gum, both sides as one.
  const [upperRow, lowerRow] = [
    foldHumanArch(teeth, "upper"),
    foldHumanArch(teeth, "lower"),
  ];
  const { corner } = findHumanArchTurns(upperRow);
  const canine: IAutoMovieHumanToothPlacement = upperRow[corner]!;
  const lowerMolar: IAutoMovieHumanToothPlacement = lowerRow[findHumanArchTurns(
    lowerRow,
  ).molar]!;
  const lowerIncisor: IAutoMovieHumanToothPlacement = lowerRow[0]!;
  const upperIncisor: IAutoMovieHumanToothPlacement = upperRow[0]!;
  function outer(t: IAutoMovieHumanToothPlacement): number {
    return t.neck[2] + (t.out[2] * t.crown.depth) / 2;
  }
  const upperReach: number =
    upperIncisor.crown.height +
      HUMAN_MOUTH_PRIOR_GINGIVA +
      HUMAN_MOUTH_PRIOR_MUCOSA;
  const centre: number = edge[1] + overlap / 2;
  // The lower cover shares the placed jaw landmark with the teeth as in VocalTractLab. The
  // neck already includes the crown tilt, occlusal cant and bite clearance. Turn at the gum
  // cover. The floor's mucosa lies below it.
  const lowerReach: number =
    centre - lowerIncisor.neck[1] +
      HUMAN_MOUTH_PRIOR_GINGIVA +
      HUMAN_MOUTH_PRIOR_MUCOSA / 2;
  // Fit the vestibule's parabola through the central incisor's clearance.
  // The gum extends outward from each neck by a crown half-depth and
  // half a mucosa (humanGingiva). Read both coordinates there: its labial
  // face stands farther to the side than its neck, where the rail has
  // already swept back. Limit the sweep by each anterior tooth's gum.
  const vestibuleWidth: number = outer(canine) + HUMAN_MOUTH_PRIOR_MUCOSA;
  function gum(t: IAutoMovieHumanToothPlacement): [number, number] {
    const d: number = (t.crown.depth + HUMAN_MOUTH_PRIOR_MUCOSA) / 2;
    const z: number = t.neck[2] + t.out[2] * d;
    const share: number = z / vestibuleWidth;
    return [t.neck[0] + t.out[0] * d, share * share];
  }
  const [labialGum, shareSquared] = gum(upperIncisor);
  const reach: number = Math.max(
    labialGum,
    ...profile.map(([x]: readonly [number, number]): number => start + x),
  ) + HUMAN_MOUTH_PRIOR_MUCOSA;
  let sweep: number = Infinity;
  for (const tooth of upperRow.slice(1, corner + 1)) {
    const [x, q] = gum(tooth);
    sweep =
      Math.min(sweep, (reach - x - HUMAN_MOUTH_PRIOR_MUCOSA) / (q - shareSquared));
    for (const [lx, lz] of humanMouthCrownLabialSupport(tooth)) {
      const share: number = lz / vestibuleWidth;
      const lq: number = share * share;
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
  // The tongue rests inside the lower arch: its tip stands a mucosa behind the
  // central incisors' lingual faces (`humanMouthLingualCurve`) and a mucosa
  // under their edges, its height follows its length, and each section's half
  // width is bounded by the crowns beside it (`humanMouthCrownLingualBounds`).
  const lingualCurve: [number, number][] = humanMouthLingualCurve(lowerRow);
  const lowerEdge: number = lowerIncisor.neck[1] +
    lowerIncisor.axis[1] * humanCrownReach(lowerIncisor.crown);
  const tongueTipTop: number = lowerEdge - HUMAN_MOUTH_PRIOR_MUCOSA;
  const tongueTip: number = lingualCurve.at(-1)![0] - HUMAN_MOUTH_PRIOR_MUCOSA;
  const tongueMolars: number = lowerMolar.neck[0];
  // The root lies behind the molars, between the angles of the jaw.
  const angle: number = inputs.gonion + HUMAN_MOUTH_PRIOR_MUCOSA;
  const tongueBack: number = Math.min(angle, tongueMolars);
  if (angle > tongueMolars)
    notes.push({
      node: "mouth.tongue",
      contract: "the angle of the jaw lies behind the molars",
      detail: `The angle of the jaw lies ${(angle - tongueMolars).toFixed(1)} mm ahead of the first lower molars, where the root of the tongue has no room. The tongue is drawn from the molars.`,
    });
  // The law's tip meets the placed tip, so no section of the blade shifts.
  const tongueLaw: IHumanMouthTongueLaw = HUMAN_MOUTH_PRIOR_TONGUE;
  const tongueLen: number = tongueTip - tongueBack;
  const tongueHeight: number = tongueLaw.height * tongueLen;
  const tongueFloor: number = tongueTipTop - tongueLaw.tip * tongueHeight;
  const tongueDorsum: number = tongueFloor + tongueHeight;
  const tongueStations: number[] = tongueLaw.shares.map(
    (share: number): number => tongueBack + share * tongueLen,
  );
  const supportQueries: IHumanTongueSupportQuery[] = tongueStations.map(
    (x: number, i: number): IHumanTongueSupportQuery => ({
      x,
      from: tongueFloor + tongueLaw.bottom[i]! * tongueHeight,
      to: tongueFloor + tongueLaw.top[i]! * tongueHeight,
    }),
  );
  const supportBounds: number[] = humanMouthCrownLingualBounds(
    teeth,
    supportQueries,
  );
  // The tongue stations arrive from the root to the tip.
  let k = 0;
  const lingualAt = (x: number): number => {
    const first: [number, number] = lingualCurve[0]!;
    const last: [number, number] = lingualCurve.at(-1)!;
    if (x <= first[0]) return first[1];
    if (x >= last[0]) return last[1];
    while (k + 2 < lingualCurve.length && lingualCurve[k + 1]![0] < x) ++k;
    const [x0, z0]: [number, number] = lingualCurve[k]!;
    const [x1, z1]: [number, number] = lingualCurve[k + 1]!;
    return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
  };
  const margin: [number, number][] = [];
  const firstLingual: [number, number] = lingualCurve[0]!;
  if (tongueStations.every(
    (x: number, i: number): boolean => x > firstLingual[0] || supportBounds[i] === Infinity,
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
    if (bound !== Infinity && bound > HUMAN_MOUTH_PRIOR_MUCOSA) {
      if (margin.length === 0 || x > margin.at(-1)![0] + 1e-6)
        margin.push([x, bound]);
      else if (Math.abs(x - margin.at(-1)![0]) <= 1e-6)
        margin[margin.length - 1]![1] = Math.min(margin.at(-1)![1], bound);
    }
  }
  const measured: IAutoMovieHumanTongueRest = {
    tip: tongueTip,
    back: tongueBack,
    tipTop: tongueTipTop,
    dorsum: tongueDorsum,
    floor: tongueFloor,
    margin: margin.length >= 2 ? margin : lingualCurve,
    molars: tongueMolars,
  };
  const tongue: typeof measured = features?.draw("tongue", undefined, { teeth }, (): typeof measured => measured, (
    part: typeof measured,
  ): boolean =>
    part.tip === measured.tip && part.back === measured.back && part.molars === measured.molars &&
    part.dorsum > part.floor && part.tipTop > part.floor && part.margin.length === measured.margin.length &&
    part.margin.every((
      [x, half]: typeof measured.margin[number],
      i: number,
    ): boolean => x === measured.margin[i]![0] && half > HUMAN_MOUTH_PRIOR_MUCOSA && half <= measured.margin[i]![1]),
  ) ?? measured;
  const lining: () => ReturnType<typeof humanOralCavity> = (): ReturnType<typeof humanOralCavity> =>
    humanOralCavity(upperRow, tongue, dentition.palatalIndex);
  const cavity: ReturnType<typeof humanOralCavity> = features?.draw("mouth", undefined, { teeth, tongue }, lining, (
    part: ReturnType<typeof humanOralCavity>,
  ): boolean =>
    part.cavity.length >= 2 && part.cavity.at(-1)!.x === tongue.back && part.pharynx[0] < tongue.back &&
    part.cavity.every((
      section: typeof part.cavity[number],
      i: number,
    ): boolean => section.width > 0 && section.up > 0 && section.down > 0 &&
      (i === 0 || section.x <= part.cavity[i - 1]!.x)),
  ) ?? lining();
  const mouth: IAutoMovieHumanOralAnatomy = {
    stomion: inputs.stomion,
    width: inputs.width,
    upper: inputs.upper,
    lower: inputs.lower,
    subnasale: inputs.subnasale,
    menton: [inputs.menton[0], inputs.menton[1]],
    cervical: [inputs.cervical[0], inputs.cervical[1]],
    contact,
    front,
    teeth,
    gum: dentition.gum,
    edge,
    cant,
    jaw: [inputs.jaw[0], inputs.jaw[1]],
    vestibule,
    ...cavity,
    ridge: [
      upperIncisor.neck[0] - upperIncisor.crown.depth,
      upperIncisor.neck[1] - HUMAN_MOUTH_PRIOR_MUCOSA,
    ],
    tongue,
  };
  return { mouth };
}

/** The smallest way that two decimals of a millimetre show. */
const SHOWN: number = 0.005;
