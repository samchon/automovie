import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelRelation,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { UPRIGHT_PIANO_BUILD } from "./UPRIGHT_PIANO_BUILD";
import { UPRIGHT_PIANO_COLORS } from "./UPRIGHT_PIANO_COLORS";
import { listPianoKeys } from "./listPianoKeys";

type Dimension = AutoMovieArchetypeInstrument.Dimension;
type Affordance = AutoMovieArchetypeUprightPiano.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Keys = ReturnType<typeof listPianoKeys>[number];

/** Where the pedals stand, in units of the damper pedal's `right`. */
const PEDALS = [
  { name: "damper", side: 1 },
  { name: "soft", side: -1 },
  { name: "middle", side: 0 },
] as const;

/** A hinge's axis along the keyboard, and the parts' height across it. */
const ALONG_KEYS = { out: { x: 1, y: 0, z: 0 }, along: "y" } as const;

/**
 * An upright piano: a hollow case of a back, two sides, a floor, two front
 * panels and a lid; two cheeks beside the keyboard with the key bed between
 * them; its keys, each on its own `key<n>` button; the fallboard open behind them
 * on its `lid` hinge; and its pedals, whose levers go through slots of the lower
 * panel. The action, the strings and the keys' levers behind the panels are not
 * made.
 *
 * The piano stands with its back on the origin's `Z` and the keyboard toward
 * `+Z`, centred on `X`; a player faces it along `-Z`, so the bass is at `-X`.
 * White keys lie side by side a seventh of an octave each. A black key lies on
 * the line between its white neighbours, which are cut out beside it, raised
 * above them and shorter. The key bed lies a key's dip below the keys.
 */
export function declareUprightPiano(
  params: AutoMovieArchetypeUprightPiano.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const build: AutoMovieArchetypeUprightPiano.IBuild = {
    ...UPRIGHT_PIANO_BUILD,
    ...params.build,
  };
  const { white, blackWidth, gap, cheek, fallboard, pedal } = params;
  const colors = { ...UPRIGHT_PIANO_COLORS, ...params.colors };
  const { panel } = build;

  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const keyLength = { dimension: "keyLength" } as const;
  const blackLength = { dimension: "blackLength" } as const;
  const dip = { dimension: "dip" } as const;
  const keyHeight = { dimension: "keyHeight" } as const;
  const blackRise = { dimension: "blackRise" } as const;

  const step = {
    operator: "/",
    left: { dimension: "octave" },
    right: 7,
  } as const;
  const body = difference<Dimension>({ dimension: "depth" }, keyLength);
  const between = difference<Dimension>(width, 2 * panel);
  const wall = difference<Dimension>(height, panel);
  const cheekHeight = sum<Dimension>(keyHeight, blackRise);
  const hinged = { y: sum<Dimension>(cheekHeight, fallboard) };
  const sill = difference<Dimension>(keyHeight, white);
  const groups = listPianoKeys(build.keys, build.lowest);
  const whites: number = groups
    .filter(({ cut }) => cut !== null)
    .reduce((total, { keys }) => total + keys.length, 0);
  const keyboard = scaled<Dimension>(whites, step);
  const span = difference<Dimension>(width, 2 * cheek);

  const front = { part: "lower-panel", align: { y: "min", z: "max" } } as const;
  const pedals = PEDALS.filter(
    ({ name }) =>
      name === "damper" || build.pedals === 3 || (build.pedals === 2 && name === "soft"),
  ).map(({ name, side }) => ({
    neck: `${name}-pedal-neck`,
    plate: `${name}-pedal-plate`,
    button: `${name}Pedal` as const,
    hinge: `${name}PedalHinge` as const,
    x: side * pedal.right,
  }));
  const plates: readonly string[] = pedals.map(({ plate }) => plate);
  const necks: readonly string[] = pedals.map(({ neck }) => neck);

  const box = (
    id: string,
    size: Node<{ width: number; height: number; depth: number }>,
    color: string = colors.case,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: { type: "box", ...size },
    color,
  });

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "upright piano",
    draw,
    parts: [
      box("back", { width: between, height: wall, depth: build.back }),
      box("side-left", { width: panel, height: wall, depth: body }),
      box("side-right", { width: panel, height: wall, depth: body }),
      box("floor", {
        width: between,
        height: panel,
        depth: difference<Dimension>(body, build.back + panel),
      }),
      {
        id: "lower-panel",
        shape: {
          type: "extrusion",
          outer: rectangleOutline<Dimension>(between, sill, {
            x: 0,
            y: scaled(0.5, sill),
          }),
          holes: pedals.map(({ x }) =>
            rectangleOutline<Dimension>(
              build.neck * pedal.width + 2 * build.play,
              pedal.thickness + 2 * build.play,
              { x, y: pedal.restHeight - pedal.thickness / 2 },
            ),
          ),
          depth: panel,
        },
        color: colors.case,
      },
      box("upper-panel", {
        width: between,
        height: difference<Dimension>(wall, sill),
        depth: panel,
      }),
      box("top-lid", { width, height: panel, depth: body }),
      box("cheek-left", { width: cheek, height: cheekHeight, depth: keyLength }),
      box("cheek-right", { width: cheek, height: cheekHeight, depth: keyLength }),
      box("key-bed", { width: span, height: params.bedThickness, depth: keyLength }),
      ...(build.keyBlocks
        ? ["key-block-left", "key-block-right"].map((id) =>
            box(id, {
              width: scaled<Dimension>(0.5, difference<Dimension>(span, keyboard)),
              height: sum<Dimension>(sum<Dimension>(dip, white), blackRise),
              depth: keyLength,
            }),
          )
        : []),
      box("fallboard", { width: keyboard, height: keyLength, depth: fallboard }),
      ...pedals.flatMap(({ neck, plate }) => [
        box(
          neck,
          {
            width: build.neck * pedal.width,
            height: pedal.thickness,
            depth: pedal.projection + pedal.thickness - pedal.depth / 2,
          },
          colors.pedal,
        ),
        box(
          plate,
          { width: pedal.width, height: pedal.thickness, depth: pedal.depth },
          colors.pedal,
        ),
      ]),
      ...groups.map(({ id, cut }) =>
        cut === null
          ? box(
              id,
              {
                width: blackWidth,
                height: sum<Dimension>(blackRise, white),
                depth: blackLength,
              },
              colors.black,
            )
          : whiteKey(id, cut),
      ),
    ],
    repeats: groups.map(keyRow),
    connections: [
      {
        parent: { part: null },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      ...(["max", "min"] as const).map(
        (side): Node<IAutoMovieModelConnection> => ({
          parent: { part: "back", align: { x: side, y: "min", z: "min" } },
          child: {
            part: side === "max" ? "side-left" : "side-right",
            align: { x: opposite(side), y: "min", z: "min" },
          },
        }),
      ),
      {
        parent: { part: "back", align: { y: "min", z: "max" } },
        child: { part: "floor", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { z: body } },
        child: { part: "lower-panel", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "lower-panel", align: { y: "max", z: "max" } },
        child: { part: "upper-panel", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "back", align: { y: "max", z: "min" } },
        child: { part: "top-lid", align: { y: "min", z: "min" } },
      },
      ...(["max", "min"] as const).flatMap(
        (side): Node<IAutoMovieModelConnection>[] => [
          {
            parent: {
              part: side === "max" ? "side-left" : "side-right",
              align: { x: side, y: "min", z: "max" },
            },
            child: {
              part: side === "max" ? "cheek-left" : "cheek-right",
              align: { x: side, y: "min", z: "min" },
            },
          },
          ...(build.keyBlocks
            ? [
                {
                  parent: {
                    part: "key-bed",
                    align: { x: side, y: "max", z: "min" },
                  },
                  child: {
                    part: side === "max" ? "key-block-left" : "key-block-right",
                    align: { x: side, y: "min", z: "min" },
                  },
                } as const,
              ]
            : []),
        ],
      ),
      {
        parent: { ...front, offset: { y: difference<Dimension>(sill, dip) } },
        child: { part: "key-bed", align: { y: "max", z: "min" } },
      },
      {
        parent: { ...front, offset: hinged },
        child: { part: "fallboard", align: { y: "min", z: "min" } },
      },
      ...pedals.flatMap((
        { neck, plate, x },
      ): Node<IAutoMovieModelConnection>[] => [
        {
          parent: {
            ...front,
            offset: { x, y: pedal.restHeight, z: pedal.projection },
          },
          child: { part: plate, align: { y: "max" } },
        },
        {
          parent: { part: plate, align: { y: "max", z: "min" } },
          child: { part: neck, align: { y: "max", z: "max" } },
        },
      ]),
      ...groups.map(
        ({ id, cut }): Node<IAutoMovieModelConnection> =>
          cut === null
            ? {
                parent: { part: null, offset: { y: dip } },
                child: { part: id, align: { y: "min", z: "min" } },
              }
            : {
                // The outline is drawn from above, its height toward the player.
                parent: {
                  part: null,
                  offset: { y: dip, z: scaled(0.5, keyLength) },
                  turn: { x: 90 },
                },
                child: { part: id, align: { z: "max" } },
              },
      ),
    ],
    joints: touching([
      ...pedals.flatMap(
        ({ neck, plate, button, hinge, x }): Node<
          IAutoMovieModelJoint<Affordance>
        >[] => [
          {
            id: hinge,
            kind: "hinge",
            at: {
              ...front,
              offset: { x, y: pedal.restHeight },
              facing: ALONG_KEYS,
            },
            travel: pedal.travel,
            carries: [neck, plate],
          },
          {
            id: button,
            kind: "slider",
            axis: PRESSED,
            label: "pedal",
            at: { part: plate, align: { y: "max" } },
            width: pedal.width,
            depth: pedal.depth,
            carries: [],
          },
        ],
      ),
      {
        id: "lid",
        kind: "hinge",
        at: { ...front, offset: hinged, facing: ALONG_KEYS },
        travel: build.fall,
        carries: ["fallboard"],
      },
      {
        id: "topLid",
        kind: "hinge",
        at: {
          part: "back",
          align: { y: "max", z: "min" },
          offset: { y: panel },
          facing: { out: { x: -1, y: 0, z: 0 }, along: "y" },
        },
        travel: build.open,
        carries: ["top-lid"],
      },
    ]),
    relations: [
      {
        type: "apart",
        things: groups.map(({ id }) => id),
        from: groups.map(({ id }) => id),
      },
      { type: "apart", things: groups.map(({ id }) => id), from: ["key-bed"] },
      { type: "above", things: [...necks, ...plates] },
      { type: "apart", things: [...necks, ...plates], from: ["lower-panel"] },
      ...(pedals.length > 1
        ? [
            { type: "apart", things: plates, from: plates },
            { type: "apart", things: necks, from: necks },
          ] satisfies IAutoMovieModelRelation<Affordance>[]
        : []),
    ],
    sites: touching([
      {
        id: "keybed",
        at: {
          part: "key-bed",
          align: { y: "max" },
          offset: { y: sum<Dimension>(dip, white) },
        },
        width: keyboard,
        depth: keyLength,
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
    },
  };

  /** The keys of one shape, each at its place among the white ones. */
  function keyRow({ id, keys, below, cut }: Keys): Node<IAutoMovieModelRepeat> {
    const first: number = below[0]! + (cut === null ? 0 : 0.5) - whites / 2;
    return {
      parts: [id],
      joints: [
        {
          id: "key",
          kind: "slider",
          axis: PRESSED,
          at:
            cut === null
              ? { part: id, align: { y: "max" } }
              : {
                  // The middle of the run in front of the black keys.
                  part: id,
                  align: { z: "min" },
                  axes: "model",
                  offset: { z: scaled(0.5, blackLength) },
                  facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
                },
          travel: dip,
          carries: [id],
          rides: null,
        },
      ],
      separator: "",
      at: {
        part: "key-bed",
        align: { y: "max", z: "min" },
        offset: { x: scaled(first, step) },
      },
      course: { type: "line", along: "x", align: "min" },
      count: keys.length,
      spacing: step,
      ...(keys.length > 1
        ? { pattern: below.slice(1).map((place, i) => place - below[i]!) }
        : {}),
      numbers: keys,
    };
  }

  /** A white key seen from above, cut out where a black key lies beside it. */
  function whiteKey(
    id: string,
    cut: NonNullable<Keys["cut"]>,
  ): Node<IAutoMovieModelElement> {
    const edge = (side: 1 | -1) =>
      scaled<Dimension>(side / 2, difference<Dimension>(step, gap));
    const beside = (side: 1 | -1) =>
      scaled<Dimension>(
        side / 2,
        difference<Dimension>(step, blackWidth + 2 * gap),
      );
    const near = scaled<Dimension>(0.5, keyLength);
    const far = scaled<Dimension>(-0.5, keyLength);
    const end = difference<Dimension>(sum<Dimension>(blackLength, gap), near);
    const outer: Node<IAutoMovieModelOutlinePoint>[] = [
      { x: cut.left ? beside(-1) : edge(-1), y: far },
      { x: cut.right ? beside(1) : edge(1), y: far },
      ...(cut.right
        ? [
            { x: beside(1), y: end },
            { x: edge(1), y: end },
          ]
        : []),
      { x: edge(1), y: near },
      { x: edge(-1), y: near },
      ...(cut.left
        ? [
            { x: edge(-1), y: end },
            { x: beside(-1), y: end },
          ]
        : []),
    ];
    return {
      id,
      shape: { type: "extrusion", outer, depth: white },
      color: colors.white,
    };
  }
}

/** The other end of an axis. */
function opposite(side: "min" | "max"): "min" | "max" {
  return side === "min" ? "max" : "min";
}
