import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const SAND = { friction: 0.6, restitution: 0 } as const;

const UNITS = {
  boardLength: "m", boardWidth: "m", boardDepth: "m", gap: "m",
  reach: "m", width: "m", sandDepth: "m", mass: "kg",
} as const;

type Dim = keyof typeof UNITS;

const JUMP_PIT_RULES_SOURCE = {
  type: "web" as const,
  title: "World Athletics Competition and Technical Rules, 2020 edition",
  address: "https://athletics.lv/file/download/61151",
  reads: "Technical Rules 30.4, 31.3 and 31.4, take-off board and landing pit",
} as const;

/** Declare a take-off board with its far edge on z = 0 and level sand landing pit beyond it. */
export function declareJumpPitPart(input: {
  readonly kind?: "longJump" | "tripleJump";
  readonly boardLength?: Measure;
  readonly boardWidth?: Measure;
  readonly boardDepth?: Measure;
  readonly gap?: Measure;
  readonly reach?: Measure;
  readonly width?: Measure;
  readonly sandDepth?: Measure;
  readonly massKg?: Measure;
  readonly pressed?: IAutoMovieRigMaterial.IPressed;
  readonly colors?: Readonly<Partial<Record<"board" | "sand", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = "kind" in input ? input.kind : "longJump";
  const defaults = kind === undefined
    ? undefined
    : kind === "tripleJump"
      ? { boardLength: 1.22, boardWidth: 0.2, boardDepth: 0.05, gap: 13, reach: 22, width: 1.5, sandDepth: 0.3 }
      : { boardLength: 1.22, boardWidth: 0.2, boardDepth: 0.05, gap: 1, reach: 10, width: 1.5, sandDepth: 0.3 };
  const boardLength = input.boardLength ?? defaults?.boardLength ?? 1.22;
  const boardWidth = input.boardWidth ?? defaults?.boardWidth ?? 0.2;
  const boardDepth = input.boardDepth ?? defaults?.boardDepth ?? 0.05;
  const gap = input.gap ?? defaults?.gap ?? 1;
  const reach = input.reach ?? defaults?.reach ?? 10;
  const width = input.width ?? defaults?.width ?? 1.5;
  const sandDepth = input.sandDepth ?? defaults?.sandDepth ?? 0.3;
  const fixed: Partial<Record<Dim, number>> = {};
  const addNum = (key: Dim, value: Measure | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  addNum("boardLength", input.boardLength ?? defaults?.boardLength);
  addNum("boardWidth", input.boardWidth ?? defaults?.boardWidth);
  addNum("boardDepth", input.boardDepth ?? defaults?.boardDepth);
  addNum("gap", input.gap ?? defaults?.gap);
  addNum("reach", input.reach ?? defaults?.reach);
  addNum("width", input.width ?? defaults?.width);
  addNum("sandDepth", input.sandDepth ?? defaults?.sandDepth);
  addNum("mass", input.massKg);
  const draw = AutoMovieArchetypeDraw.draw<Dim>({
    family: "jumpPit",
    units: UNITS,
    fixed,
    limits: {
      boardLength: AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The board lies across the runway."),
      boardWidth: AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The board has a width along the runway."),
      boardDepth: kind === undefined
        ? AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The board is let into the runway.")
        : AutoMovieArchetypeDraw.limitRange<Dim>("m", 0, 0.1, { ...JUMP_PIT_RULES_SOURCE, reads: "board depth" }, { open: "minimum", required: true }),
      gap: kind === "tripleJump"
        ? AutoMovieArchetypeDraw.limitRange<Dim>("m", 11, null, "World Athletics TR31.4, take-off line to near end of landing area", { required: true })
        : AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The sand begins beyond the take-off line."),
      reach: kind === "longJump"
        ? AutoMovieArchetypeDraw.limitRange<Dim>("m", 10, null, "World Athletics TR30.4, take-off line to far end of landing area", { required: true })
        : kind === "tripleJump"
          ? AutoMovieArchetypeDraw.limitRange<Dim>("m", 21, null, "World Athletics TR31.3, take-off line to far end of landing area", { required: true })
          : AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The sand has a far end."),
      width: AutoMovieArchetypeDraw.limitPositive<Dim>("m", "The sand has a width."),
      sandDepth: AutoMovieArchetypeDraw.limitPositive<Dim>("m", "Sand fills the pit to a depth."),
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<Dim>({
        terms: { reach: 1, gap: -1 },
        minimum: 0,
        reason: "The sand ends beyond the place where it begins.",
      }),
    ],
  });
  const length = AutoMovieArchetypeMeasure.difference(reach, gap);
  const near = AutoMovieArchetypeMeasure.product([-0.5, boardWidth]);
  const far = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([gap, reach])]);
  return buildAssembly({
    draw,
    ...(input.massKg === undefined ? {} : { totalKg: input.massKg }),
    parts: {
      board: {
        shape: { type: "box", width: boardLength, height: boardDepth, depth: boardWidth },
        at: [0, AutoMovieArchetypeMeasure.product([-0.5, boardDepth]), near],
        material: "wood",
        color: input.colors?.board ?? "#e0c08a",
        weight: input.massKg === undefined ? { type: "density", kgPerM3: 500 } : { type: "allocated" },
        drawing: SPORT_FIELD_DRAWINGS.jumpBoard,
      },
      sand: {
        shape: { type: "box", width, height: sandDepth, depth: length },
        at: [0, AutoMovieArchetypeMeasure.product([-0.5, sandDepth]), far],
        material: "sand",
        color: input.colors?.sand ?? "#e8d6a5",
        weight: input.massKg === undefined ? { type: "density", kgPerM3: 1600 } : { type: "allocated" },
      },
    },
    sites: {
      board: AutoMovieArchetypeContact.top({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, near], []),
        width: boardLength,
        depth: boardWidth,
      }),
      sand: AutoMovieArchetypeContact.top({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, far], []),
        width,
        depth: length,
      }),
    },
    rig: {
      materials: [{ id: "sand", ...SAND, ...(input.pressed === undefined ? {} : { pressed: input.pressed }) }],
    },
  });
}
