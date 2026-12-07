import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

/*
 * The inchworm's reaches, solved on its body in its middle plane: a chain from
 * the feet's balls to the wrists, from which the fold's and the plank's
 * distances from the feet to the hands are read, and the shape at each
 * placement of the hands and the feet that seeds its stance's solve (the walk's
 * postures are the support planner's, `crawlInchworm`).
 *
 * Each foot pivots on its ball with the ankle at its standing angle to the
 * shank, the heel lifting as far as the shank leans forward (the leg's lean and
 * the knee's bend), up to the toes' extension range; the leg runs at `LEG` of
 * its length to the hip joints; the trunk is the hip joints' middle to the
 * shoulders'; the arm runs straight at `ARM` of its length to the wrist over
 * its flat palm. The places of the hands and the feet leave the chain one
 * freedom, closed by how bearing hands are held: the arms hang plumb, the
 * shoulders an arm over the wrists, as the plank is cued ("hands under the
 * shoulders"). The hips then lie a trunk from the shoulders on the leg's arc,
 * at the higher of the two places (the pike above the line from the feet to the
 * shoulders), so the hip angle (the leg's to the trunk's) opens as the hands go
 * out and closes as the feet come in. The plank is the straight body, the
 * furthest the hands go; the fold is the shape whose hip flexes until the
 * thigh's collider meets the abdomen's within the skin's give, the hip's range
 * at most, the flexion read from the hip angle, the trunk's upright lean, the
 * thigh's rest angle and its turn off the leg's line by the bent knee (the
 * spine's own flexion, which would fold further, is not used). A dog's arms in line with the trunk are not reached: the dog and the
 * plank stand the hands nearly as far from the feet, so the distance cannot
 * tell them apart.
 */
/**
 * The resolution of the fold's flexion, degrees: the film's angle
 * refinement (`AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE`), which moves
 * a thigh's front about 2 mm against the abdomen.
 */
export const CRAWL_CHAIN_RESOLUTION: number =
  AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
