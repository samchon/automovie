import type { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { horseEquineEarProfiles } from "../equine-animation-data/horseEquineEarProfiles";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import type { IQuadrupedProportionsLengths } from "./IQuadrupedProportionsLengths";
import type { IQuadrupedProportionsMassShares } from "./IQuadrupedProportionsMassShares";
import type { IQuadrupedProportionsStance } from "./IQuadrupedProportionsStance";

const JENSEN: Readonly<AutoMovieArchetypeEquine.IMeans> = {
  withers: 1.72,
  girth: 2.04,
  mass: 640,
};

const LENGTHS: Readonly<IQuadrupedProportionsLengths> = {
  fore: [0.189, 0.236, 0.173, 0.114],
  hind: [0.221, 0.237, 0.227, 0.113],
  trunk: 0.813,
};

const STANCE: Readonly<IQuadrupedProportionsStance> = {
  fore: [-46.5, 0, 0, 32.6],
  hind: [25, -35, 0, 32.6],
};

const BACK: number = 0.95;

const MASS: Readonly<IQuadrupedProportionsMassShares> = {
  trunk: 59.5,
  neck: 7,
  head: 4.4,
  tail: 0.1,
  fore: [4.6, 0.9, 0.3, 0.3],
  hind: [6.9, 1, 0.4, 0.3],
};

const BUTTOCK: number = 185 / 172;

const BODY: AutoMovieArchetypeQuadrupedBody.IBody = {
  lengths: LENGTHS,
  stance: STANCE,
  back: BACK,
  buttock: BUTTOCK,
  mass: { ...MASS, withers: 0 },
  withers: 0.05,
  neck: { root: 0.06, radius: 0.08 },
  head: {
    poll: { rise: 0.27, ahead: 0.27 },
    nose: { drop: 0.31, ahead: 0.18 },
    radius: 0.06,
    mouth: 0.03,
    // Krebs et al. 2021's measured ear length with a transferred breadth (`EquineEarProfiles.horse`), an authored coarse jaw inside the head (half its radius, hinged 0.15 of the head's length below the poll) an authored coarse upper lip (0.4 of its radius from 0.75 of its length to the nose) and authored coarse nostrils (0.3 of its radius, set 0.4 back on the nose cap).
    ears: horseEquineEarProfiles(),
    jaw: { radius: 0.5, hinge: 0.15 },
    lip: { radius: 0.4, root: 0.75 },
    nostrils: { radius: 0.3, back: 0.4 },
  },
  tail: { radius: 0.02, drop: 0.4, back: 0.1, dock: 0.65 },
  bones: {
    upperLimb: 0.055,
    lowerLimb: 0.035,
    cannon: 0.022,
    pastern: 0.022,
  },
  // Chavez Perea 2022 (veterinary thesis, Universidad Católica de Santa María, Arequipa), Table 4: 28 male police horses measured 50.93 cm body width over 76.70 cm body depth by hipometer. The thesis names no landmark for either, so taking their ratio at the heart girth is this body's assumption. The pony, donkey, mule and foal that share this body take it as a transfer.
  section: 50.93 / 76.7,
  // Ünal et al. 2025 (Arch Anim Breed 68:253, Fig. 8, 24 Arabian and 24 Thoroughbred horses): 43.52 cm between the outer sides of the two shoulder joints (articulatio humeri) and 21.79 cm between their inner sides, at 154.85 cm at the withers. The joints' centres stand midway, a quarter of the two widths' sum from the median plane. The hind limbs share the plane (`ITrackShoulders`); it lies well inside its outer bound, half the width between the tuber coxae, 0.176 of the height at the withers in 172 Polish Koniks (47.7 over 135.5 cm; Animals 2026, doi 10.3390/ani16081190, Table 1).
  track: { shoulders: (43.52 + 21.79) / 4 / 154.85 },
  colors: { coat: "#8a5a3a", tail: "#3a2a1e" },
  foot: "hoof",
};

const PROFILE: AutoMovieArchetypeEquine.IProfile = {
  archetype: "horse",
  names: {
    saddle: "saddle horse",
    harness: "driving horse",
    both: "postilion horse",
    pack: "pack horse",
    bare: "untacked horse",
    bareback: "bareback horse",
    sidesaddle: "side-saddle horse",
    surcingle: "vaulting horse",
  },
  bands: HORSE_BANDS,
  girth: (withers: number): number =>
    (withers * JENSEN.girth) / JENSEN.withers,
  body: BODY,
  table: AutoMovieArchetypeEquineGait.TABLE,
};

/**
 * The horse's reference means, segment lengths, stance, mass shares, body and
 * profile, read by the horse and equid producers.
 */
export const HorseRecipe = {
  JENSEN,
  LENGTHS,
  STANCE,
  BACK,
  MASS,
  BUTTOCK,
  BODY,
  PROFILE,
} as const;
