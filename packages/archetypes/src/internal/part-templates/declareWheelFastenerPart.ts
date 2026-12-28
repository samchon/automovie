import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a central hex wheel fastener rotating on the hub pilot with an exterior hex drive face.
 */
export function declareWheelFastenerPart(params: {
  readonly clampRadius?: Measure;
  readonly hexRadius?: Measure;
  readonly length?: Measure;
  readonly kg?: Measure;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const clampRadius: Measure = params.clampRadius ?? 0.032;
  const hexRadius: Measure = params.hexRadius ?? 0.018;
  const length: Measure = params.length ?? 0.035;
  const material: string = params.material ?? "steel";

  const seat = A.frame({
    mount: partPort([0, 0, 0], "base"),
    thread: partPort([0, 0, 0], "support"),
  });

  const head: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: clampRadius, inner: 0 },
          { y: length, outer: hexRadius, inner: 0 },
        ],
      },
      material,
      weight: { type: "measured", kg: params.kg ?? 0.35 },
    },
    ports: {
      root: partPort([0, 0, 0], "base"),
      drive: partPort([0, length, 0], "support"),
    },
    sites: {
      drive: {
        frame: partFrame([0, length, 0]),
        surface: { type: "round", radius: hexRadius },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  return A.assemble({
    base: "seat",
    uses: { seat: A.use(seat), head: A.use(head) },
    joins: {
      turn: A.hinge(A.ref("seat", "thread"), A.ref("head", "root"), "endless"),
    },
    ports: {
      mount: A.ref("seat", "mount"),
      drive: A.ref("head", "drive"),
    },
    sites: { drive: A.ref("head", "drive") },
    controls: { turn: { joint: "turn" } },
  });
}
