import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareTennisNetPart } from "../../internal/templates/tennis-net/declareTennisNetPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";

const GOAL_ITF_SOURCE = {
  type: "web",
  title: "ITF Rules of Tennis 2026, Rule 1",
  address: "https://www.world.tennis/media/7221/2026-rules-of-tennis-english.pdf",
  reads: "doubles court 10.97 m wide; net 1.07 m at the posts and 0.914 m at the centre; posts' centres 0.914 m outside the doubles court, at most 15 cm square and 2.5 cm above the net cord; cord at most 0.8 cm; band 5 to 6.35 cm deep",
} as const;

/** A tennis net between two posts, taped, with its centre strap. */
export namespace AutoMovieArchetypeTennisNet {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The net's free sizes, metres unless stated. */
  export type Dimension = "bar" | "height" | "mass" | "offset" | "post" | "width";

  /** The size of the net's own build. */
  export interface IBuild {
    readonly cord: number;
    readonly strap: number;
    readonly above: number;
    readonly tape: number;
    readonly pitch: number;
    readonly twine: number;
    readonly panel: number;
  }

  /** Stock net build sizes, metres. */
  export const BUILD: Readonly<IBuild> = {
    cord: 0.008, strap: 0.05, above: 0.025, tape: 0.055,
    pitch: 0.045, twine: 0.0035, panel: 0.005,
  };

  /** The unit of each size of a tennis net. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bar: "m", height: "m", mass: "kg", offset: "m", post: "m", width: "m",
  };

  /** The sizes the rules give a tennis net. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = {
    width: AutoMovieArchetypeDraw.value("m", 10.97, { ...GOAL_ITF_SOURCE, reads: `${GOAL_ITF_SOURCE.reads}; the doubles court` }),
    height: AutoMovieArchetypeDraw.value("m", 0.914, { ...GOAL_ITF_SOURCE, reads: `${GOAL_ITF_SOURCE.reads}; at the centre` }),
    post: AutoMovieArchetypeDraw.value("m", 1.07, { ...GOAL_ITF_SOURCE, reads: `${GOAL_ITF_SOURCE.reads}; at the posts` }),
    offset: AutoMovieArchetypeDraw.value("m", 0.914, GOAL_ITF_SOURCE),
    bar: AutoMovieArchetypeDraw.value("m", 0.15, { ...GOAL_ITF_SOURCE, reads: `${GOAL_ITF_SOURCE.reads}; the post; the model takes the limit` }),
  };

  /** Reference net density and mass. */
  export const REFERENCE = { netDensity: 0.05, mass: 30 } as const;

  /** Measured netting that hangs limp from the cord, posts and centre strap. */
  export interface IMesh extends Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> {
    readonly weight: number;
  }

  /** A tennis net as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, Measure>>> {
    readonly massKg?: Measure;
    readonly build?: Partial<IBuild>;
    readonly mesh?: IMesh;
    readonly hemEdges?: boolean;
    readonly colors?: Readonly<Partial<Record<"post" | "tape" | "net", string>>>;
  }

  /** Declare a regulation tennis net as one part spanning the XY plane. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTennisNetPart(params);
  }
}
