import { SCISSORS_COLORS } from "./SCISSORS_COLORS";
import { SCISSORS_UNITS } from "./SCISSORS_UNITS";
import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeScissors } from "../../../templates/props/tool/AutoMovieArchetypeScissors";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Scissors lying flat with two crossed halves, rings and a pivot hinge. */
export function declareScissorsPart(
  params: AutoMovieArchetypeScissors.IPartParams = {},
): IAutoMoviePartAssembly {
  const colorsInput: typeof AutoMovieArchetypeScissors.COLORS = SCISSORS_COLORS;
  const units: typeof AutoMovieArchetypeScissors.UNITS = SCISSORS_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const get = (key: string, fallback: number): M =>
    ((params as Readonly<Record<string, unknown>>)[key] as M | undefined) ?? fallback;
  const length: M = get("length", 0.15);
  const blade: M = get("blade", 0.07);
  const bladeWidth: M = get("bladeWidth", 0.012);
  const thickness: M = get("thickness", 0.002);
  const ring: M = get("ring", 0.02);
  const bow: M = get("bow", 0.004);
  const bowHeight: M | undefined = (params as Readonly<Record<string, M | undefined>>).bowHeight;
  const overlap: M | undefined = (params as Readonly<Record<string, M | undefined>>).overlap;
  const screw: M | undefined = (params as Readonly<Record<string, M | undefined>>).screw;
  const handSign: 1 | -1 = params.handedness === "left" ? -1 : 1;
  const opening: M = get("opening", 30);
  const allocated = params.kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ringRadius = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([ring, bow])]);
  const ringTube =
    bowHeight === undefined
      ? AutoMovieArchetypeMeasure.product([0.5, bow])
      : AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.least([bow, bowHeight])]);
  const zRing = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.difference(length, blade)]), ringRadius);
  const xRing = AutoMovieArchetypeMeasure.product([handSign, ringRadius]);
  const thumbX = AutoMovieArchetypeMeasure.product([-1, xRing]);
  const thumbFrame = AutoMovieArchetypeLocalFrame.turns([thumbX, 0, zRing], []);
  const halfLength = AutoMovieArchetypeMeasure.product([0.5, blade]);
  const bladeCenterZ =
    overlap === undefined
      ? halfLength
      : AutoMovieArchetypeMeasure.difference(halfLength, AutoMovieArchetypeMeasure.product([0.5, overlap]));
  const makeBlade = (color: string): IAutoMoviePartLeaf => AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", color, 7850), shape: { type: "box", width: bladeWidth, height: thickness, depth: blade } },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const ringLeaf = (color: string): IAutoMoviePartLeaf => AutoMovieArchetypeTurned.torus({
    matter: matter("steel", color, 7850),
    radius: ringRadius,
    tube: ringTube,
  });
  const shank = (x: M, color: string): IAutoMoviePartLeaf => AutoMovieArchetypeBar.between({
    matter: matter("steel", color, 7850),
    from: [0, 0, 0],
    to: [x, 0, zRing],
    radius: AutoMovieArchetypeMeasure.product([0.25, bladeWidth]),
  });
  const useOf = (part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse => {
    if (!("part" in part)) return AutoMovieArchetypePart.use(part, { slot: { demand: { mount: "base" } } });
    const { part: inner, ...rest } = part;
    return AutoMovieArchetypePart.use(inner, { ...rest, slot: { demand: { mount: "base" } } });
  };
  const lowerBladeMount = AutoMovieArchetypeLocalFrame.turns([0, 0, bladeCenterZ], []);
  const upperBladeMount = AutoMovieArchetypeLocalFrame.turns([0, 0, bladeCenterZ], []);
  const upperFrame = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
    fingerMount: { frame: thumbFrame, accepts: "support" },
    shankMount: { frame: identity, accepts: "support" },
    bladeMount: { frame: upperBladeMount, accepts: "support" },
    thumbRing: { frame: thumbFrame, accepts: "both" },
    cutEdge: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, halfLength], []), accepts: "both" },
    tip: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, blade], []), accepts: "both" },
  }, {
    thumbRing: AutoMovieArchetypeContact.round({
      frame: thumbFrame,
      radius: ringRadius,
      thickness: bow,
    }),
  });
  const upperUnit = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(upperFrame),
      upperBlade: params.upperBlade === undefined
        ? AutoMovieArchetypePart.use(makeBlade(colors.upperBlade))
        : useOf(params.upperBlade),
      upperRing: params.thumbHandle === undefined ? AutoMovieArchetypePart.use(ringLeaf(colors.upperRing)) : useOf(params.thumbHandle),
      upperShank: AutoMovieArchetypePart.use(shank(thumbX, colors.upperBlade)),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bladeMount"), AutoMovieArchetypePart.ref("upperBlade", "base")),
      ring: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "fingerMount"), AutoMovieArchetypePart.ref("upperRing", "base")),
      shank: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shankMount"), AutoMovieArchetypePart.ref("upperShank", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      thumbRing: AutoMovieArchetypePart.ref("frame", "thumbRing"),
      cutEdge: AutoMovieArchetypePart.ref("frame", "cutEdge"),
      tip: AutoMovieArchetypePart.ref("frame", "tip"),
    },
    sites: { thumbRing: AutoMovieArchetypePart.ref("frame", "thumbRing") },
  });
  const rootFrame = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
    pivotMount: { frame: identity, accepts: "support" },
    fingerMount: { frame: AutoMovieArchetypeLocalFrame.turns([xRing, 0, zRing], []), accepts: "support" },
    shankMount: { frame: identity, accepts: "support" },
    bladeMount: { frame: lowerBladeMount, accepts: "support" },
    fingerRing: { frame: AutoMovieArchetypeLocalFrame.turns([xRing, 0, zRing], []), accepts: "both" },
    cutEdge: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, halfLength], []), accepts: "both" },
    tip: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, blade], []), accepts: "both" },
  }, {
    fingerRing: AutoMovieArchetypeContact.round({
      frame: AutoMovieArchetypeLocalFrame.turns([xRing, 0, zRing], []),
      radius: ringRadius,
      thickness: bow,
    }),
    cutEdge: AutoMovieArchetypeContact.edge({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, halfLength], [0, 1, 0], [0, 0, 1]),
      length: blade,
    }),
    tip: AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, blade], []),
    }),
  });
  const screwLeaf: IAutoMoviePartLeaf | undefined =
    screw === undefined
      ? undefined
      : AutoMovieArchetypeTurned.solid({
          matter: { material: "steel", color: colors.lowerBlade, weight: { type: "drawing" } },
          stations: [
            { y: AutoMovieArchetypeMeasure.product([-0.5, thickness]), radius: AutoMovieArchetypeMeasure.product([0.5, screw]) },
            { y: AutoMovieArchetypeMeasure.product([0.5, thickness]), radius: AutoMovieArchetypeMeasure.product([0.5, screw]) },
          ],
        });
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(rootFrame),
      lowerBlade: params.lowerBlade === undefined
        ? AutoMovieArchetypePart.use(makeBlade(colors.lowerBlade))
        : useOf(params.lowerBlade),
      lowerRing: params.fingerHandle === undefined ? AutoMovieArchetypePart.use(ringLeaf(colors.lowerRing)) : useOf(params.fingerHandle),
      lowerShank: AutoMovieArchetypePart.use(shank(xRing, colors.lowerBlade)),
      ...(screwLeaf === undefined ? {} : { screw: AutoMovieArchetypePart.use(screwLeaf) }),
      upper: AutoMovieArchetypePart.use(upperUnit),
    },
    joins: {
      lowerBlade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "bladeMount"), AutoMovieArchetypePart.ref("lowerBlade", "base")),
      lowerRing: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "fingerMount"), AutoMovieArchetypePart.ref("lowerRing", "base")),
      lowerShank: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "shankMount"), AutoMovieArchetypePart.ref("lowerShank", "base")),
      ...(screwLeaf === undefined
        ? {}
        : { screw: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "pivotMount"), AutoMovieArchetypePart.ref("screw", "base")) }),
      pivot: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", "pivotMount"),
        AutoMovieArchetypePart.ref("upper", "base"),
        [0, opening],
      ),
    },
    controls: { pivot: { joint: "pivot" } },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      fingerRing: AutoMovieArchetypePart.ref("root", "fingerRing"),
      thumbRing: AutoMovieArchetypePart.ref("upper", "thumbRing"),
      cutEdge: AutoMovieArchetypePart.ref("root", "cutEdge"),
      tip: AutoMovieArchetypePart.ref("root", "tip"),
    },
    ...(params.kg === undefined ? {} : { totalKg: params.kg }),
    draw: { family: "scissors", units },
  });
}
