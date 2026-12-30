import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { HORSE_LENGTHS } from "./HORSE_LENGTHS";
import { HORSE_STANCE } from "./HORSE_STANCE";

/** The horse's body: the shared quadruped body's proportions and shapes. */
export const HORSE_BODY: Omit<AutoMovieArchetypeQuadrupedBody.IBody, "mass" | "colors"> = {
  lengths: HORSE_LENGTHS,
  stance: HORSE_STANCE,
  // Estimated: the back where the saddle sits.
  back: 0.95,
  // The point of buttock behind the point of shoulder.
  buttock: quotient<never>(185, 172),
  withers: 0.05,
  neck: { root: 0.06, radius: 0.08 },
  head: {
    poll: { rise: 0.27, ahead: 0.27 },
    nose: { drop: 0.31, ahead: 0.18 },
    radius: 0.06,
    mouth: 0.03,
    // Salamanca-Carreño et al. 2020 (Animals 10:679, doi 10.3390/ani10040679, PMC7222724, Table S1): 150 adult horses (137 uncastrated males and 13 females), mean ear length 15.1813 cm (sum 2277.2 cm), mean ear width 7.8547 cm (sum 1178.2 cm), mean withers height 133.946 cm (sum 20091.9 cm; Table 3 rounds to 133.9 cm). Plate thickness (1/10 of width) and neutral splay are estimated planar proxy geometry.
    ears: {
      length: quotient<never>(2277.2, 20091.9),
      width: quotient<never>(1178.2, 20091.9),
      plateThickness: scaled<never>(0.1, quotient<never>(1178.2, 20091.9)),
      direction: { x: 0.3, y: 1, z: 0.1 },
    },
    // An estimated coarse jaw inside the head (half its radius, hinged 0.15 of the head's length below the poll), an estimated coarse upper lip (0.4 of its radius from 0.75 of its length to the nose) and estimated coarse nostrils (0.3 of its radius, set 0.4 back on the nose cap).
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
  // Chavez Perea 2022 (veterinary thesis, Universidad Católica de Santa María, Arequipa), Table 4: 28 male police horses measured 50.93 cm body width over 76.70 cm body depth by hipometer. The thesis names no landmark for either, so taking their ratio at the heart girth is this body's assumption.
  section: { across: 50.93, along: 76.7 },
  // Ünal et al. 2025 (Arch Anim Breed 68:253, Fig. 8, 24 Arabian and 24 Thoroughbred horses): 43.52 cm between the outer sides of the two shoulder joints (articulatio humeri) and 21.79 cm between their inner sides, at 154.85 cm at the withers. The joints' centres stand midway, a quarter of the two widths' sum from the median plane. The hind limbs share the plane (`ITrack`); it lies well inside its outer bound, half the width between the tuber coxae, 0.176 of the height at the withers in 172 Polish Koniks (47.7 over 135.5 cm; Animals 2026, doi 10.3390/ani16081190, Table 1).
  track: { shoulders: quotient<never>(scaled<never>(0.25, sum<never>(43.52, 21.79)), 154.85) },
  foot: "hoof",
};
