import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanMouthPrior,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanOralCavitySection,
  IAutoMovieHumanTongueRest,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import type { IHumanMouthConstruction } from "../IHumanMouthConstruction";
import { humanMouthArch } from "../mouth-arch/humanMouthArch";
import { humanMouthArchPlace } from "../mouth-arch/humanMouthArchPlace";
import type { IHumanTongueSupportQuery } from "../mouth-construction/IHumanTongueSupportQuery";
import { findHumanArchTurns } from "../mouth-construction/findHumanArchTurns";
import { foldHumanArch } from "../mouth-construction/foldHumanArch";
import { humanBiteClearance } from "../mouth-construction/humanBiteClearance";
import { humanCrownReach } from "../mouth-construction/humanCrownReach";
import { humanMouthCrownLabialSupport } from "../mouth-construction/humanMouthCrownLabialSupport";
import { humanMouthCrownLingualBounds } from "../mouth-construction/humanMouthCrownLingualBounds";
import { humanMouthLingualCurve } from "../mouth-construction/humanMouthLingualCurve";
import { humanOralCavity } from "../mouth-construction/humanOralCavity";
import { humanToothLabialProfile } from "../mouth-construction/humanToothLabialProfile";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import type { IHumanDentition } from "../mouth-prior/IHumanDentition";
import type { IHumanMouthTongueLaw } from "../mouth-prior/IHumanMouthTongueLaw";
import { resolveHumanDentition } from "../mouth-prior/resolveHumanDentition";
import { humanMouthAccuracy } from "./humanMouthAccuracy";
import { sampleHumanMouthContact } from "./sampleHumanMouthContact";

/** The smallest way that two decimals of a millimetre show. */
const SHOWN: number = 0.005;

/**
 * Place the mouth's teeth, lining and tongue from the head.
 *
 * @param notes Takes an entry for each piece that does not fit. It is placed all
 *   the same.
 */
export function humanMouthCreate(
  inputs: IHumanMouthConstruction.IInputs,
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanMouthConstruction.IOutput {
  const accuracy: number = humanMouthAccuracy(inputs.accuracy);
  const contact: number[] = sampleHumanMouthContact(inputs.contact, accuracy);
  const front: number = inputs.front(inputs.stomion, 0);
  const labrale: number = inputs.front(inputs.stomion + inputs.upper, 0);

  // The upper central incisors' labial faces stand the lip's thickness behind
  // the labrale, the vermilion border's front (Holdaway), read on their
  // crowns as built (`humanToothLabialProfile`) at its height within them,
  // and their edges the rest display below the stomion.
  const dentition: IHumanDentition = resolveHumanDentition(
    inputs.dentition,
    inputs.sex,
  );
  const cant: number = Math.tan((dentition.occlusalCant * Math.PI) / 180);
  const labial: number = labrale - dentition.upperLipThickness;
  const tip: number = inputs.stomion - dentition.incisorDisplay;

  // One arch carries both sides, so it is as long as the mean of their crowns.
  const usual: IAutoMovieHumanMouthPrior.ITooth[] = dentition.upper.right.map(
    ({ name, kind, ...own }, i): IAutoMovieHumanMouthPrior.ITooth => {
      const other: IAutoMovieHumanMouthPrior.ITooth = dentition.upper.left[i]!;
      return {
        name, kind,
        width: (own.width + other.width) / 2,
        depth: (own.depth + other.depth) / 2,
        height: (own.height + other.height) / 2,
        neck: (own.neck + other.neck) / 2,
      };
    },
  );

  // The arch runs through the crowns' contacts, and the occlusal plane through
  // the upper central incisors' edges. Placed with the arch's front at zero and
  // the plane through their own edge, they give their edge's and face's places
  // on it; the face at the labrale's height fixes the arch's front.
  const upperArch: IHumanMouthArch.IArch =
    humanMouthArch(usual, dentition.intermolarWidth, accuracy);
  function central(at: number): IAutoMovieHumanToothPlacement {
    return humanMouthArchPlace(
      { right: usual.slice(0, 1), left: [] },
      upperArch,
      0,
      0,
      [at, tip],
      cant,
      0,
      "upper",
      accuracy,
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
  const start: number = labial - (x0 + ((x1 - x0) * (height - y0)) / (y1 - y0));
  const edge: [number, number] = [start + offset, tip];
  const teeth: IAutoMovieHumanToothPlacement[] = [
    ...humanMouthArchPlace(
      dentition.upper,
      upperArch,
      0,
      start,
      edge,
      cant,
      0,
      "upper",
      accuracy,
      notes,
    ),
    ...humanMouthArchPlace(
      dentition.lower,
      upperArch,
      dentition.overjet,
      start,
      edge,
      cant,
      dentition.overbite,
      "lower",
      accuracy,
      notes,
    ),
  ];

  const drop: number = humanBiteClearance(teeth);
  for (const tooth of teeth) if (tooth.jaw === "lower") tooth.neck[1] -= drop;
  const overlap: number = dentition.overbite - drop;
  if (inputs.dentition?.overbite !== undefined && drop >= SHOWN) notes.push({
    node: "mouth.teeth",
    contract: "the overbite that was asked for",
    detail: `The crowns would run into each other, so the lower teeth stand ${drop.toFixed(2)} mm lower and overlap the upper ones by ${overlap.toFixed(2)} mm and not ${dentition.overbite.toFixed(2)} mm.`,
  });

  // The wall wraps the front teeth and the attached gum, both sides as one.
  const [upperRow, lowerRow] = [foldHumanArch(teeth, "upper"), foldHumanArch(teeth, "lower")];
  const { corner } = findHumanArchTurns(upperRow);
  const canine: IAutoMovieHumanToothPlacement = upperRow[corner]!;
  const lowerMolar: IAutoMovieHumanToothPlacement = lowerRow[findHumanArchTurns(lowerRow).molar]!;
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
  // The lower cover shares the placed jaw landmark with the teeth as in
  // VocalTractLab (backend df30392f, VocalTract.cpp L576-L751). The neck
  // already includes the crown tilt, occlusal cant and bite clearance.
  // Turn at the gum cover. The floor's mucosa lies below it.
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
    return [t.neck[0] + t.out[0] * d, (z / vestibuleWidth) ** 2];
  }
  const [labialGum, shareSquared] = gum(upperIncisor);
  const reach: number = Math.max(
    labialGum,
    ...profile.map(([x]: [number, number]): number => start + x),
  ) + HUMAN_MOUTH_PRIOR_MUCOSA;
  let sweep: number = Infinity;
  for (const tooth of upperRow.slice(1, corner + 1)) {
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
  // The tongue rests inside the lower arch: its tip stands a mucosa behind the
  // central incisors' lingual faces (`humanMouthLingualCurve`) and a mucosa
  // under their edges, its height follows its length, and each section's half
  // width is bounded by the crowns beside it (`humanMouthCrownLingualBounds`).
  const lingualCurve: [number, number][] = humanMouthLingualCurve(teeth);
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
    if (Number.isFinite(bound) && bound > HUMAN_MOUTH_PRIOR_MUCOSA) {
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
    front,
    teeth,
    gum: dentition.gum,
    edge,
    cant,
    jaw: [inputs.jaw[0], inputs.jaw[1]],
    vestibule,
    ...humanOralCavity(upperRow, tongue, dentition.palatalIndex),
    ridge: [
      upperIncisor.neck[0] - upperIncisor.crown.depth,
      upperIncisor.neck[1] - HUMAN_MOUTH_PRIOR_MUCOSA,
    ],
    tongue,
  };
  return { mouth };
}
