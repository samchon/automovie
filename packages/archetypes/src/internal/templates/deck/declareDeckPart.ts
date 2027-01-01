import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { DECK_COLORS } from "./DECK_COLORS";
import { DECK_GUARD } from "./DECK_GUARD";
import { DECK_REFERENCE } from "./DECK_REFERENCE";
import { DECK_RULES } from "./DECK_RULES";
import { DECK_UNITS } from "./DECK_UNITS";
import type { DeckColored } from "./DeckColored";
import type { DeckDrawnDimension } from "./DeckDrawnDimension";
import type { IDeckPartInput } from "./IDeckPartInput";
import type { Size } from "./Size";

type E = IAutoMovieModelDeclaration.IExpression<string>;

type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;

type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const sum = (...terms: readonly E[]): E =>
  terms.length === 0 ? 0 : terms.length === 1 ? terms[0]! : AutoMovieArchetypeMeasure.sum([terms[0]!, terms[1]!, ...terms.slice(2)]);

const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);

const prod = (...factors: readonly E[]): E =>
  factors.length === 0 ? 1 : factors.length === 1 ? factors[0]! : AutoMovieArchetypeMeasure.product([factors[0]!, factors[1]!, ...factors.slice(2)]);

const div = (a: E, b: E): E => AutoMovieArchetypeMeasure.ratio(a, b);

const half = (v: E): E => prod(0.5, v);

const neg = (v: E): E => prod(-1, v);

const idFrame = (xyz: readonly [E, E, E] = [0, 0, 0]): Frame => AutoMovieArchetypeLocalFrame.turns(xyz, []);

const port = (frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort =>
  AutoMovieArchetypeLocalFrame.port(frame, accepts);

/**
 * Declare a stretch of steel weather deck whose walking surface is `Y = 0`,
 * with ISO 5480-checked (or specimen) stanchions, toprails and intermediate rails along both sides.
 */
export function declareDeckPart(params: IDeckPartInput = {}): IAutoMoviePartAssembly {
  const {
    guard = "iso5480",
    length = DECK_REFERENCE.length,
    beam = DECK_REFERENCE.beam,
    plate = DECK_REFERENCE.plate,
    colors: colorOverrides,
    drawings,
    ...stated
  } = params;
  const colors: Readonly<Record<DeckColored, string>> = { ...DECK_COLORS, ...colorOverrides };
  const rail: Record<DeckDrawnDimension, number> = { ...DECK_GUARD };
  for (const name of Object.keys(rail) as DeckDrawnDimension[]) {
    rail[name] = stated[name] ?? rail[name];
  }

  if (guard === "specimen") {
    return buildDeck(length, { ...rail, beam, plate }, colors, drawings);
  }

  const bindings: Record<Size | "length", E> = { ...rail, length, beam, plate };
  const symbolic: Record<Size, E> = {
    height: AutoMovieArchetypeMeasure.quantity("height"),
    toprail: AutoMovieArchetypeMeasure.quantity("toprail"),
    wall: AutoMovieArchetypeMeasure.quantity("wall"),
    rail: AutoMovieArchetypeMeasure.quantity("rail"),
    lowest: AutoMovieArchetypeMeasure.quantity("lowest"),
    opening: AutoMovieArchetypeMeasure.quantity("opening"),
    spacing: AutoMovieArchetypeMeasure.quantity("spacing"),
    breadth: AutoMovieArchetypeMeasure.quantity("breadth"),
    thickness: AutoMovieArchetypeMeasure.quantity("thickness"),
    beam: AutoMovieArchetypeMeasure.quantity("beam"),
    plate: AutoMovieArchetypeMeasure.quantity("plate"),
  };
  const inner = buildDeck(AutoMovieArchetypeMeasure.quantity("length"), symbolic, colors, drawings);
  const { minBeam: _minBeam, mass: _mass, ...units } = DECK_UNITS;
  const draw = AutoMovieArchetypeDraw.draw<Size | "length">({
    family: "deck",
    units,
    limits: DECK_RULES,
  });

  const rows = [inner, ...(inner.variants ?? [])];
  const fwd = (field: "ports" | "sites") =>
    Object.fromEntries(rows.flatMap((r) => Object.keys(r[field] ?? {})).map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)]));
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: fwd("ports"),
    sites: fwd("sites"),
  });
}

function buildDeck(
  length: E,
  size: Readonly<Record<Size, E>>,
  colors: Readonly<Record<DeckColored, string>>,
  drawings: IDeckPartInput["drawings"],
): IAutoMoviePartAssembly {
  const { beam, plate, height, toprail, wall, rail, lowest, opening, spacing, breadth, thickness } = size;
  const posts: E = diff(1, AutoMovieArchetypeMeasure.floor(div(neg(length), spacing)));
  const top: E = diff(height, half(toprail));
  const rise: E = diff(height, sum(toprail, lowest));

  const plateMatter = { ...AutoMovieArchetypeMatter.weighed("steel"), color: colors.plate };
  const guardMatter = { ...AutoMovieArchetypeMatter.weighed("steel"), color: colors.guard };

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: port(idFrame(), "both"),
    plateMount: port(idFrame([0, neg(half(plate)), 0]), "support"),
  };
  const bodySites: Record<string, Site> = {
    top: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0]),
      width: diff(beam, prod(2, breadth)),
      depth: length,
    }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const sites: Record<string, IAutoMoviePartAssembly.IRef> = {
    top: AutoMovieArchetypePart.ref("body", "top"),
  };

  uses.plate = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.leaf({
      element: { ...plateMatter, shape: { type: "box", width: beam, height: plate, depth: length } },
      ports: { base: port(idFrame()) },
      ...(drawings?.["body-plate"] === undefined ? {} : { drawing: drawings["body-plate"] }),
    }),
  );
  joins.plate = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("body", "plateMount"),
    AutoMovieArchetypePart.ref("plate", "base"),
  );

  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const x: E = prod(0.5, sign, diff(beam, breadth));

    const stanchionKey = `${side}Stanchion`;
    bodyPorts[`m_${stanchionKey}`] = port(idFrame([x, half(top), 0]), "support");
    uses[stanchionKey] = AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
      member: AutoMovieArchetypePart.leaf({
        element: { ...guardMatter, shape: { type: "box", width: breadth, height: top, depth: thickness } },
        ports: { base: port(idFrame()) },
        ...(drawings?.[`body-${stanchionKey}`] === undefined ? {} : { drawing: drawings[`body-${stanchionKey}`] }),
      }),

        course: {
          shape: { type: "line", along: "z", align: "center", length: diff(length, thickness) },
          count: posts,
        },

    }));
    joins[stanchionKey] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `m_${stanchionKey}`),
      AutoMovieArchetypePart.ref(stanchionKey, "base"),
    );

    const toprailKey = `${side}Toprail`;
    const halfLen = half(length);
    bodyPorts[`m_${toprailKey}`] = port(AutoMovieArchetypeLocalFrame.facing([x, top, neg(halfLen)], [0, 0, 1]), "support");
    uses[toprailKey] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          ...guardMatter,
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: half(toprail), inner: diff(half(toprail), wall) },
              { y: length, outer: half(toprail), inner: diff(half(toprail), wall) },
            ],
          },
        },
        ports: { base: port(idFrame()) },
        ...(drawings?.[`body-${toprailKey}`] === undefined ? {} : { drawing: drawings[`body-${toprailKey}`] }),
      }),
    );
    joins[toprailKey] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `m_${toprailKey}`),
      AutoMovieArchetypePart.ref(toprailKey, "base"),
    );

    const railKey = `${side}Rail`;
    bodyPorts[`m_${railKey}`] = port(
      AutoMovieArchetypeLocalFrame.facing([x, sum(lowest, half(rail)), halfLen], [0, 0, -1]),
      "support",
    );
    uses[railKey] = AutoMovieArchetypePart.use(AutoMovieArchetypeCourse.part({
      member: AutoMovieArchetypePart.leaf({
        element: {
          ...guardMatter,
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: half(rail), inner: 0 },
              { y: length, outer: half(rail), inner: 0 },
            ],
          },
        },
        ports: { base: port(idFrame()) },
        ...(drawings?.[`body-${railKey}`] === undefined ? {} : { drawing: drawings[`body-${railKey}`] }),
      }),

        course: {
          shape: { type: "line", along: "z", align: "min", length: rise, space: "start" },
          spacing: { most: sum(rail, opening) },
        },

    }));
    joins[railKey] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `m_${railKey}`),
      AutoMovieArchetypePart.ref(railKey, "base"),
    );

    bodySites[railKey] = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([x, top, 0], [0, 1, 0], [0, 0, 1]),
      length,
      radius: half(toprail),
    });
    sites[railKey] = AutoMovieArchetypePart.ref("body", railKey);
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "leftRightRails",
          across: "x",
          pairs: [["leftRail", "rightRail"]],
        }),
      ],
    },
  });
}
