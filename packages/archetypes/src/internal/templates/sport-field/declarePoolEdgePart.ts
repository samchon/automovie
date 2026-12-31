import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

/** Declare a pool end wall, submerged rest ledge and optional sloped starting platform. */
export function declarePoolEdgePart(input: {
  readonly width?: Measure;
  readonly freeboard?: Measure;
  readonly poolDepth?: Measure;
  readonly ledgeDepth?: Measure;
  readonly ledgeWidth?: Measure;
  readonly deck?: Measure;
  readonly ledge?: Measure;
  readonly massKg?: Measure;
  readonly platform?: boolean;
  readonly platformHeight?: Measure;
  readonly platformSize?: Measure;
  readonly slab?: Measure;
  readonly slope?: Measure;
  readonly gripHeight?: Measure;
  readonly grip?: Measure;
  readonly handRoom?: Measure;
  readonly colors?: Readonly<Partial<Record<"wall" | "pedestal" | "platform" | "grip", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 2.5;
  const freeboard = input.freeboard ?? 0.3;
  const poolDepth = input.poolDepth ?? 1.35;
  const ledgeDepth = input.ledgeDepth ?? 1.2;
  const ledgeWidth = input.ledgeWidth ?? 0.125;
  const deck = input.deck ?? 1;
  const ledge = input.ledge ?? 0.1;
  const wallH = AutoMovieArchetypeMeasure.sum([freeboard, poolDepth]);
  const waterY = AutoMovieArchetypeMeasure.product([-1, freeboard]);
  const restY = AutoMovieArchetypeMeasure.difference(waterY, ledgeDepth);
  const colors = {
    wall: input.colors?.wall ?? "#d9dcd6",
    pedestal: input.colors?.pedestal ?? "#e7e9ec",
    platform: input.colors?.platform ?? "#3a6ea5",
    grip: input.colors?.grip ?? "#b9bec4",
  };
  const parts: Record<string, Parameters<typeof buildAssembly>[0]["parts"][string]> = {
    wall: {
      shape: { type: "box", width, height: wallH, depth: deck },
      at: [0, AutoMovieArchetypeMeasure.product([-0.5, wallH]), AutoMovieArchetypeMeasure.product([-0.5, deck])],
      material: "concrete",
      color: colors.wall,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.sheetY,
    },
    restLedge: {
      shape: { type: "box", width, height: ledge, depth: ledgeWidth },
      at: [
        0,
        AutoMovieArchetypeMeasure.difference(restY, AutoMovieArchetypeMeasure.product([0.5, ledge])),
        AutoMovieArchetypeMeasure.product([0.5, ledgeWidth]),
      ],
      material: "concrete",
      color: colors.wall,
      weight: { type: "allocated" },
    },
  };
  const sites: Record<string, Bind<IAutoMoviePartLeaf.ISurface>> = {
    top: AutoMovieArchetypeContact.top({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
      width,
      depth: deck,
    }),
    deckFace: AutoMovieArchetypeContact.top({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([-0.5, deck])], []),
      width,
      depth: deck,
    }),
    wall: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.product([-0.5, wallH]), 0],
        [0, 0, 1],
        [1, 0, 0],
      ),
      width,
      depth: wallH,
    }),
    edge: AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
      shape: { type: "grip", length: width, radius: 0.01 },
    }),
    water: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, waterY, 0], []),
    }),
    restEdge: AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([0, restY, ledgeWidth], []),
      shape: { type: "grip", length: width, radius: 0.01 },
    }),
  };
  const extraSites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  if (input.platform === true) {
    const platformHeight = input.platformHeight ?? 0.625;
    const platformSize = input.platformSize ?? 0.5;
    const slab = input.slab ?? 0.04;
    const slope = input.slope ?? 5;
    const gripHeight = input.gripHeight ?? 0.45;
    const grip = input.grip ?? 0.03;
    const handRoom = input.handRoom ?? 0.08;
    const rise = AutoMovieArchetypeMeasure.difference(platformHeight, freeboard);
    const halfSize = AutoMovieArchetypeMeasure.product([0.5, platformSize]);
    const halfSlab = AutoMovieArchetypeMeasure.product([0.5, slab]);
    const setback = AutoMovieArchetypeMeasure.sum([grip, handRoom]);
    const sole = AutoMovieArchetypeMeasure.difference(platformSize, setback);
    const behindZ = AutoMovieArchetypeMeasure.product([
      -0.5,
      AutoMovieArchetypeMeasure.sum([platformSize, setback]),
    ]);
    const pedHeight = AutoMovieArchetypeMeasure.difference(rise, halfSlab);
    const handY = AutoMovieArchetypeMeasure.difference(gripHeight, freeboard);
    const gripR = AutoMovieArchetypeMeasure.product([0.5, grip]);
    const barZ = AutoMovieArchetypeMeasure.product([-0.5, grip]);

    parts.pedestal = {
      shape: { type: "box", width: platformSize, height: pedHeight, depth: sole },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, pedHeight]), behindZ],
      material: "composite",
      color: colors.pedestal,
      weight: { type: "allocated" },
    };
    parts.top = {
      shape: { type: "box", width: platformSize, height: slab, depth: platformSize },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, rise, AutoMovieArchetypeMeasure.product([-1, halfSize])],
        [{ axis: "x", degrees: slope }],
      ),
      baseFrame: AutoMovieArchetypeLocalFrame.turns([0, halfSlab, 0], []),
      material: "composite",
      color: colors.platform,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.treadY,
      sites: {
        platform: AutoMovieArchetypeContact.top({
          frame: AutoMovieArchetypeLocalFrame.turns([0, halfSlab, 0], []),
          width: platformSize,
          depth: platformSize,
        }),
        face: AutoMovieArchetypeContact.grip({
          frame: AutoMovieArchetypeLocalFrame.turns([0, halfSlab, halfSize], []),
          length: platformSize,
          radius: halfSlab,
        }),
      },
    };
    extraSites.platform = AutoMovieArchetypePart.ref("top", "platform");
    extraSites.face = AutoMovieArchetypePart.ref("top", "face");
    parts.backstrokeGrip = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: gripR },
          { y: platformSize, outer: gripR },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.product([-1, halfSize]), handY, barZ],
        [{ axis: "z", degrees: -90 }],
      ),
      material: "steel",
      color: colors.grip,
      weight: { type: "allocated" },
    };
    sites.backstrokeGrip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, handY, barZ], [0, 0, 1], [1, 0, 0]),
      length: platformSize,
      radius: gripR,
    });
  }
  return buildAssembly({
    parts,
    sites,
    extraSites,
    totalKg: input.massKg ?? 3050,
  });
}
