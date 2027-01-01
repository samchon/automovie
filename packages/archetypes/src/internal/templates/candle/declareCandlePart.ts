import { CANDLE_REFERENCE } from "./CANDLE_REFERENCE";
import { CANDLE_COLORS } from "./CANDLE_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeCandle } from "../../../templates/props/AutoMovieArchetypeCandle";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function matter(kind: "wax" | "fabric", allocated: boolean, color: string) {
  const base = allocated ? AutoMovieArchetypeMatter.shared(kind) : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

/** A candle shaft and wick composed from public turned and bar leaves. */
export function declareCandlePart(
  params: AutoMovieArchetypeCandle.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeCandle.REFERENCE = CANDLE_REFERENCE;
  const colors: typeof AutoMovieArchetypeCandle.COLORS = CANDLE_COLORS;
  const length: Measure = params.length ?? reference.length;
  const diameter: Measure = params.diameter ?? reference.diameter;
  const wick: Measure = params.wick ?? 0.006;
  const wire: Measure = params.wire ?? 0.002;
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const waxHeight: Measure = AutoMovieArchetypeMeasure.difference(length, wick);
  const wireRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, wire]);
  const authoredSize =
    params.length !== undefined || params.diameter !== undefined ||
    params.wick !== undefined || params.wire !== undefined;
  const allocated = params.kg !== undefined || !authoredSize;
  const totalKg: Measure | undefined = params.kg ?? (authoredSize ? undefined : reference.mass);
  const waxColor = params.colors?.wax ?? colors.wax;
  const wickColor = params.colors?.wick ?? colors.wick;
  const gripLength: Measure = AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([2, wick]));
  const shaft = AutoMovieArchetypeTurned.solid({
    matter: matter("wax", allocated, waxColor),
    stations: [
      { y: 0, radius },
      { y: waxHeight, radius },
    ],
    grips: {
      grip: {
        at: AutoMovieArchetypeMeasure.product([0.5, length]),
        length: gripLength,
        radius,
      },
    },
  });
  const wickLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.straight({
      matter: matter("fabric", allocated, wickColor),
      length: wick,
      radius: wireRadius,
    }),
    sites: {
      light: {
        frame: { type: "facing", xyz: [0, wick, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "point" },
      },
    },
  };
  return AutoMovieArchetypePart.assemble({
    base: "wax",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      wax: AutoMovieArchetypePart.use(shaft),
      wick: AutoMovieArchetypePart.use(wickLeaf),
    },
    joins: {
      wick: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("wax", "top"),
        AutoMovieArchetypePart.ref("wick", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("wax", "base") },
    sites: {
      grip: AutoMovieArchetypePart.ref("wax", "grip"),
      light: AutoMovieArchetypePart.ref("wick", "light"),
    },
  });
}
