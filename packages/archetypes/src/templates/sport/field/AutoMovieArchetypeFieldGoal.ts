import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareFieldGoalPart } from "../../../internal/templates/sport-field/declareFieldGoalPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const GOAL_IFAB_SOURCE = {
  type: "web",
  title: "IFAB Laws of the Game, Law 1.10",
  address: "https://www.theifab.com/laws/latest/the-field-of-play/",
  reads: "7.32 m between the inside of the posts, 2.44 m from the crossbar's lower edge to the ground, posts and crossbar of the same width and depth, at most 12 cm",
} as const;
const GOAL_FIH_SOURCE = {
  type: "web",
  title: "FIH Rules of Hockey 2026, Field and Equipment Specification 1.5",
  address: "https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf",
} as const;
const GOAL_IIHF_SOURCE = {
  type: "web",
  title: "IIHF Rule Book 2026–27, §2.1",
  address: "https://test.rulebook.iihf.com/documents/rule-book-2026-27/2",
} as const;
const GOAL_SIXES_SOURCE = {
  type: "web",
  title: "World Lacrosse Sixes Rule Book 2026–28, §1.2.1",
  address: "https://worldlacrosse.sport/wp-content/uploads/2026/05/26-28-Sixes-Rule-Book_v2_0526.pdf",
} as const;
const GOAL_IHF_SOURCE = {
  type: "web",
  title: "IHF Rules of the Game for Indoor Handball, 1:2",
  address: "https://www.ihf.info/sites/default/files/2025-07/09A%20-%20Rules%20of%20the%20Game_Indoor%20Handball_E.pdf",
} as const;

/** A field, court or ice goal facing +Z. */
export namespace AutoMovieArchetypeFieldGoal {
  export type Dimension = "bar" | "height" | "lean" | "mass" | "slope" | "width";
  export type Hem =
    | "hemCrossbar" | "hemCrest" | "hemFoot"
    | `hem${"Post" | "Top" | "Rear" | "Side"}${"Left" | "Right"}`;
  export type Affordance = "crossbar" | "leftPost" | "rightPost" | "mouth" | Hem;
  export type Kind = "footballGoal" | "fieldHockeyGoal" | "iceHockeyGoal" | "lacrosseGoal" | "handballGoal";
  export type Colored = "frame" | "stay" | "net";
  export interface IPocket {
    readonly base: number;
    readonly crest: number;
    readonly twine: number;
    readonly stay: number;
    readonly pitch: number;
  }
  export interface IFrame {
    readonly section: "round" | "square";
    readonly color: string;
    readonly pocket: IPocket;
  }
  /** Measured netting that hangs limp from the frame hems and gives under a ball. */
  export interface IMesh extends Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> {
    readonly weight: number;
  }
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bar: "m", height: "m", lean: "m", mass: "kg", slope: "m", width: "m",
  };
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>> = {
    footballGoal: {
      width: AutoMovieArchetypeDraw.value("m", 7.32, GOAL_IFAB_SOURCE),
      height: AutoMovieArchetypeDraw.value("m", 2.44, GOAL_IFAB_SOURCE),
      bar: AutoMovieArchetypeDraw.value("m", 0.12, { ...GOAL_IFAB_SOURCE, reads: `${GOAL_IFAB_SOURCE.reads}; the model takes the limit` }),
    },
    fieldHockeyGoal: {
      width: AutoMovieArchetypeDraw.value("m", 3.66, GOAL_FIH_SOURCE),
      height: AutoMovieArchetypeDraw.value("m", 2.14, GOAL_FIH_SOURCE),
      bar: AutoMovieArchetypeDraw.value("m", 0.05, GOAL_FIH_SOURCE),
    },
    iceHockeyGoal: {
      width: AutoMovieArchetypeDraw.value("m", 1.83, GOAL_IIHF_SOURCE),
      height: AutoMovieArchetypeDraw.value("m", 1.22, GOAL_IIHF_SOURCE),
    },
    lacrosseGoal: {
      width: AutoMovieArchetypeDraw.value("m", 1.83, GOAL_SIXES_SOURCE),
      height: AutoMovieArchetypeDraw.value("m", 1.83, GOAL_SIXES_SOURCE),
      bar: AutoMovieArchetypeDraw.value("m", 0.05, GOAL_SIXES_SOURCE),
    },
    handballGoal: {
      width: AutoMovieArchetypeDraw.value("m", 3, GOAL_IHF_SOURCE),
      height: AutoMovieArchetypeDraw.value("m", 2, GOAL_IHF_SOURCE),
      bar: AutoMovieArchetypeDraw.value("m", 0.08, GOAL_IHF_SOURCE),
    },
  };
  export const REFERENCE = {
    footballGoal: { mass: 100 },
    fieldHockeyGoal: { mass: 50 },
    iceHockeyGoal: { mass: 30, bar: 0.05 },
    lacrosseGoal: { mass: 20 },
    handballGoal: { mass: 30 },
  } as const;
  export const CHOICES = {
    kind: ["footballGoal", "fieldHockeyGoal", "iceHockeyGoal", "lacrosseGoal", "handballGoal"] as const,
  } as const;

  export interface IPartParams {
    readonly kind?: Kind;
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly height?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly bar?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly section?: "round" | "square";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly pocket?: Readonly<Partial<IPocket>> | null;
    readonly mesh?: IMesh;
    readonly hemEdges?: boolean;
  }

  /** Declare a goal frame in the XY plane facing +Z. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFieldGoalPart(params);
  }
}
