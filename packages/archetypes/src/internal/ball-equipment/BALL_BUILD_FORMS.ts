import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";

/** Leather, resin or rubber all through. */
const SOLID = { shape: "sphere" } as const;

/** Resin, celluloid or a hard core, which rings when struck. */
const HARD = { shape: "sphere", hard: true } as const;

/** Inflated. */
const INFLATED = { shape: "sphere", hollow: true } as const;

/** Rubber under a cloth of felt. */
const FELTED = { ...INFLATED, color: "#d4e157" } as const;

/**
 * What each ball is made of, its matter always a known one by name.
 *
 * The walls are estimates, since no source for a wall was read. An oval ball's
 * panels, lining and bladder take 4 mm together; between 2 and 6 mm a ball of
 * that size and mass changes its moment of inertia by about 4 %. A squash ball
 * takes 6 mm, at which rubber of 1100 kg/m3 weighs the 24 g of its rule at 40
 * mm across. The other hollow balls are thin shells: the rubber and felt of a
 * tennis ball lie within a fifth of its radius.
 *
 * The bounce of the cricket ball and of the field hockey ball is measured: 0.609
 * and 0.653 dropped 1.5 m onto steel (Haron and Ismail 2012, IOP Conf. Ser.:
 * Mater. Sci. Eng. 36 012038, table 3).
 */
export const BALL_BUILD_FORMS: Readonly<
  Record<
    AutoMovieArchetypeBall.Kind,
    AutoMovieArchetypeBall.IForm & {
      readonly material?: string;
      readonly rests?: string;
    }
  >
> = {
  football: { ...INFLATED, color: "#f2f2f2" },
  futsal: { ...INFLATED, color: "#f0e7ce" },
  basketball: { ...INFLATED, color: "#d2691e", rests: "rubber" },
  volleyball: { ...INFLATED, color: "#f5e6a8" },
  handball: { ...INFLATED, color: "#3a7bd5" },
  tennis: { ...FELTED, rests: "felt" },
  tableTennis: { ...HARD, hollow: true, color: "#fafafa" },
  padel: FELTED,
  squash: { ...INFLATED, wall: 0.006, color: "#202020" },
  baseball: { ...SOLID, color: "#f5f5f0" },
  softball: { ...SOLID, color: "#f0e68c" },
  golf: { ...HARD, color: "#fafafa" },
  cricket: { ...SOLID, color: "#9b1c1c", restitution: 0.609 },
  bowling: { ...HARD, color: "#1f3a93" },
  pool: { ...HARD, color: "#faf5e8" },
  rugby: { shape: "oval", hollow: true, wall: 0.004, color: "#f2efe6" },
  americanFootball: {
    shape: "oval",
    hollow: true,
    wall: 0.004,
    color: "#7a3e1d",
  },
  fieldHockey: { ...HARD, color: "#f5f5ec", restitution: 0.653 },
  lacrosse: { ...SOLID, color: "#fafafa" },
  puck: { shape: "disc", material: "rubber", color: "#111111" },
};
