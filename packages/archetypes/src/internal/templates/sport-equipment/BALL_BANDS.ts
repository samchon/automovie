import type { AutoMovieArchetypeBall } from "../../../templates/sport/equipment/AutoMovieArchetypeBall";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { BALL_S } from "./BALL_S";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const BALL_BANDS: Readonly<Record<AutoMovieArchetypeBall.Kind, Readonly<Partial<Record<AutoMovieArchetypeBall.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>> = {
  football: { circumference: AutoMovieArchetypeDraw.band("m", 0.68, 0.7, BALL_S("football circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.41, 0.45, BALL_S("football mass")) },
  futsal: { circumference: AutoMovieArchetypeDraw.band("m", 0.62, 0.64, BALL_S("futsal circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.4, 0.44, BALL_S("futsal mass")) },
  basketball: { circumference: AutoMovieArchetypeDraw.band("m", 0.75, 0.77, BALL_S("basketball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.58, 0.62, BALL_S("basketball mass")) },
  volleyball: { circumference: AutoMovieArchetypeDraw.band("m", 0.65, 0.67, BALL_S("volleyball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.26, 0.28, BALL_S("volleyball mass")) },
  handball: { circumference: AutoMovieArchetypeDraw.band("m", 0.58, 0.6, BALL_S("handball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.425, 0.475, BALL_S("handball mass")) },
  tennis: { diameter: AutoMovieArchetypeDraw.band("m", 0.0654, 0.0686, BALL_S("tennis diameter")), mass: AutoMovieArchetypeDraw.band("kg", 0.056, 0.0594, BALL_S("tennis mass")) },
  tableTennis: { diameter: AutoMovieArchetypeDraw.value("m", 0.04, BALL_S("table tennis diameter")), mass: AutoMovieArchetypeDraw.band("kg", 0.00267, 0.00277, BALL_S("table tennis mass")) },
  padel: { diameter: AutoMovieArchetypeDraw.band("m", 0.0635, 0.0677, BALL_S("padel diameter")), mass: AutoMovieArchetypeDraw.band("kg", 0.056, 0.0594, BALL_S("padel mass")) },
  squash: { diameter: AutoMovieArchetypeDraw.band("m", 0.0395, 0.0405, BALL_S("squash diameter")), mass: AutoMovieArchetypeDraw.band("kg", 0.023, 0.025, BALL_S("squash mass")) },
  baseball: { circumference: AutoMovieArchetypeDraw.band("m", 9 * AutoMovieArchetypeUnits.INCH, 9.25 * AutoMovieArchetypeUnits.INCH, BALL_S("baseball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 5 * AutoMovieArchetypeUnits.OUNCE, 5.25 * AutoMovieArchetypeUnits.OUNCE, BALL_S("baseball mass")) },
  softball: { circumference: AutoMovieArchetypeDraw.band("m", 0.302, 0.308, BALL_S("softball circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.178, 0.1984, BALL_S("softball mass")) },
  golf: {},
  cricket: { circumference: AutoMovieArchetypeDraw.band("m", 0.224, 0.229, BALL_S("cricket circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.1559, 0.163, BALL_S("cricket mass")) },
  bowling: { diameter: AutoMovieArchetypeDraw.band("m", 8.5 * AutoMovieArchetypeUnits.INCH, 8.595 * AutoMovieArchetypeUnits.INCH, BALL_S("bowling diameter")) },
  pool: { diameter: AutoMovieArchetypeDraw.band("m", 2.25 * AutoMovieArchetypeUnits.INCH, 2.255 * AutoMovieArchetypeUnits.INCH, BALL_S("pool diameter")), mass: AutoMovieArchetypeDraw.band("kg", 5.5 * AutoMovieArchetypeUnits.OUNCE, 6 * AutoMovieArchetypeUnits.OUNCE, BALL_S("pool mass")) },
  rugby: { circumference: AutoMovieArchetypeDraw.band("m", 0.58, 0.62, BALL_S("rugby circumference")), length: AutoMovieArchetypeDraw.band("m", 0.28, 0.3, BALL_S("rugby length")), mass: AutoMovieArchetypeDraw.band("kg", 0.41, 0.46, BALL_S("rugby mass")) },
  americanFootball: { circumference: AutoMovieArchetypeDraw.band("m", 21 * AutoMovieArchetypeUnits.INCH, 21.25 * AutoMovieArchetypeUnits.INCH, BALL_S("football circumference")), length: AutoMovieArchetypeDraw.band("m", 11 * AutoMovieArchetypeUnits.INCH, 11.25 * AutoMovieArchetypeUnits.INCH, BALL_S("football length")), mass: AutoMovieArchetypeDraw.band("kg", 14 * AutoMovieArchetypeUnits.OUNCE, 15 * AutoMovieArchetypeUnits.OUNCE, BALL_S("football mass")) },
  fieldHockey: { circumference: AutoMovieArchetypeDraw.band("m", 0.224, 0.235, BALL_S("field hockey circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.156, 0.163, BALL_S("field hockey mass")) },
  lacrosse: { circumference: AutoMovieArchetypeDraw.band("m", 0.197, 0.203, BALL_S("lacrosse circumference")), mass: AutoMovieArchetypeDraw.band("kg", 0.14175, 0.14883, BALL_S("lacrosse mass")) },
  puck: { diameter: AutoMovieArchetypeDraw.value("m", 0.076, BALL_S("puck diameter")), length: AutoMovieArchetypeDraw.value("m", 0.025, BALL_S("puck thickness")), mass: AutoMovieArchetypeDraw.band("kg", 0.156, 0.17, BALL_S("puck mass")) },
};
