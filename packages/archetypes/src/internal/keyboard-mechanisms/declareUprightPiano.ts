import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelRelation,
} from "@automovie/interface";

import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import type { InstrumentDimension } from "../instrument-construction/InstrumentDimension";
import { UPRIGHT_PIANO_BUILD } from "./UPRIGHT_PIANO_BUILD";
import { UPRIGHT_PIANO_COLORS } from "./UPRIGHT_PIANO_COLORS";
import { listPianoKeys } from "./listPianoKeys";
import { pianoPedals } from "./pianoPedals";

type Dimension = InstrumentDimension;
type Affordance = AutoMovieArchetypeUprightPiano.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Keys = ReturnType<typeof listPianoKeys>["shapes"][number];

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
  const between = difference<Dimension>(width, scaled<never>(2, panel));
  const wall = difference<Dimension>(height, panel);
  const cheekHeight = sum<Dimension>(keyHeight, blackRise);
  const hinged = { y: sum<Dimension>(cheekHeight, fallboard) };
  const sill = difference<Dimension>(keyHeight, white);
  const { whites, offset, shapes, count } = listPianoKeys(build.keys, build.lowest);
  const keyboard = scaled<Dimension>(whites, step);
  const span = difference<Dimension>(width, scaled<never>(2, cheek));

  const front = { part: "lower-panel", align: { y: "min", z: "max" } } as const;
  const box = (
    id: string,
    size: Node<{ width: number; height: number; depth: number }>,
    color: string = colors.case,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: { type: "box", ...size },
    color,
  });

  const pedalGroup = pianoPedals<IAutoMovieModelDeclaration.IGroupBody<Dimension>>(
    build.pedals,
    ({ name, side, beside }) => {
      const x = scaled<never>(side, pedal.right);
      const neck = `${name}-pedal-neck`;
      const plate = `${name}-pedal-plate`;
      return {
        parts: [
          box(
            neck,
            {
              width: scaled<never>(build.neck, pedal.width),
              height: pedal.thickness,
              depth: difference<never>(sum<never>(pedal.projection, pedal.thickness), scaled<never>(0.5, pedal.depth)),
            },
            colors.pedal,
          ),
          box(
            plate,
            { width: pedal.width, height: pedal.thickness, depth: pedal.depth },
            colors.pedal,
          ),
        ],
        holes: {
          "lower-panel": [
            rectangleOutline<Dimension>(
              sum<never>(scaled<never>(build.neck, pedal.width), scaled<never>(2, build.play)),
              sum<never>(pedal.thickness, scaled<never>(2, build.play)),
              { x, y: difference<never>(pedal.restHeight, scaled<never>(0.5, pedal.thickness)) },
            ),
          ],
        },
        connections: [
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
        ],
        joints: [{
          id: `${name}PedalHinge`,
          kind: "hinge",
          at: { ...front, offset: { x, y: pedal.restHeight }, facing: ALONG_KEYS },
          travel: pedal.travel,
          carries: [neck, plate],
        }],
        sites: touching([{
          id: `${name}Pedal`,
          at: { part: plate, align: { y: "max" } },
          width: pedal.width,
          depth: pedal.depth,
        }]),
        relations: [
          { type: "above", things: [neck, plate] },
          { type: "apart", things: [neck, plate], from: ["lower-panel"] },
          ...beside.flatMap((other): IAutoMovieModelRelation<Affordance>[] => [
            { type: "apart", things: [plate], from: [`${other}-pedal-plate`] },
            { type: "apart", things: [neck], from: [`${other}-pedal-neck`] },
          ]),
        ],
      };
    },
  );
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
        depth: difference<Dimension>(body, sum<never>(build.back, panel)),
      }),
      {
        id: "lower-panel",
        shape: {
          type: "extrusion",
          outer: rectangleOutline<Dimension>(between, sill, {
            x: 0,
            y: scaled(0.5, sill),
          }),
          holes: [],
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
    ],
    groups: [pedalGroup, {
      count,
      index: "key",
      first: 1,
      each: { groups: shapes.map(keyShape) },
    }],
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
    ],
    joints: touching([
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
      { type: "apart", things: [], from: [] },
      { type: "apart", things: [], from: ["key-bed"] },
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

  /** The chosen key stands at its own step on the bed, with no shared motion. */
  function keyShape({ id, cut, selection }: Keys): IAutoMovieModelDeclaration.IGroup<Dimension> {
    const x = scaled<Dimension | "{key}">(offset, step);
    const bed = { part: "key-bed", align: { y: "max", z: "min" } } as const;
    const part = cut === null
      ? box(id, {
          width: blackWidth,
          height: sum<Dimension>(blackRise, white),
          depth: blackLength,
        }, colors.black)
      : whiteKey(id, cut);
    return {
      ...selection,
      atFirst: {
        parts: [{ roughness: 0.8, ...part }],
        connections: [cut === null ? {
          parent: { ...bed, offset: { x, y: dip } },
          child: { part: id, align: { y: "min", z: "min" } },
        } : {
          // The white outline is drawn from above, its height toward the player.
          parent: { ...bed, offset: { x, y: dip, z: scaled(0.5, keyLength) }, turn: { x: 90 } },
          child: { part: id, align: { z: "max" } },
        }],
        joints: [{
          id: "key{key}",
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
        }],
        relationThings: { 0: [id], 1: [id] },
        relationFrom: { 0: [id] },
      },
    };
  }

  /** A white key seen from above, cut out where a black key lies beside it. */
  function whiteKey(
    id: string,
    cut: NonNullable<Keys["cut"]>,
  ): Node<IAutoMovieModelElement> {
    const edge = (side: 1 | -1) =>
      scaled<Dimension>(scaled<never>(0.5, side), difference<Dimension>(step, gap));
    const beside = (side: 1 | -1) =>
      scaled<Dimension>(
        scaled<never>(0.5, side),
        difference<Dimension>(step, sum<never>(blackWidth, scaled<never>(2, gap))),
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
