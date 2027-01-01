import { HAMMOCK_REFERENCE } from "./HAMMOCK_REFERENCE";
import { HAMMOCK_BUILD } from "./HAMMOCK_BUILD";
import { HAMMOCK_COLORS } from "./HAMMOCK_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeLoft,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFormMorph } from "../../../primitives/media/AutoMovieArchetypeFormMorph";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import type { AutoMovieArchetypeHammock } from "../../../templates/props/AutoMovieArchetypeHammock";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const SECTIONS = [
  [-0.5, 0],
  [-0.25, 0.75],
  [0, 1],
  [0.25, 0.75],
  [0.5, 0],
] as const;

const ENDS = [
  ["left", 1],
  ["right", -1],
] as const;

/** A quilted cloth between two spreader bars roped to two posts along `X`, swinging on `hanger`. */
export function declareHammockPart(
  params: AutoMovieArchetypeHammock.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeHammock.REFERENCE = HAMMOCK_REFERENCE;
  const defaultBuild: typeof AutoMovieArchetypeHammock.BUILD = HAMMOCK_BUILD;
  const defaultColors: typeof AutoMovieArchetypeHammock.COLORS = HAMMOCK_COLORS;
  const build = {
    ropes: (params.build?.ropes ?? defaultBuild.ropes) as readonly number[],
    cloth: typeof params.build?.cloth === "number" ? params.build.cloth : defaultBuild.cloth,
  };
  const colors = { ...defaultColors, ...params.colors };
  const span: Measure = params.span ?? reference.span;
  const anchorHeight: Measure = params.anchorHeight ?? reference.anchorHeight;
  const postDiameter: Measure = params.postDiameter ?? reference.postDiameter;
  const bedLength: Measure = params.bedLength ?? reference.bedLength;
  const bedWidth: Measure = params.bedWidth ?? reference.bedWidth;
  const bedThickness: Measure = params.bedThickness ?? reference.bedThickness;
  const barHeight: Measure = params.barHeight ?? reference.barHeight;
  const sag: Measure = params.sag ?? reference.sag;
  const barDiameter: Measure = params.barDiameter ?? reference.barDiameter;
  const ropeDiameter: Measure = params.ropeDiameter ?? reference.ropeDiameter;
  const swing: Measure = params.swing ?? reference.swing;
  const authored: boolean =
    params.span !== undefined ||
    params.anchorHeight !== undefined ||
    params.postDiameter !== undefined ||
    params.bedLength !== undefined ||
    params.bedWidth !== undefined ||
    params.bedThickness !== undefined ||
    params.barHeight !== undefined ||
    params.sag !== undefined ||
    params.barDiameter !== undefined ||
    params.ropeDiameter !== undefined ||
    params.build !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);

  const postRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, postDiameter]);
  const barRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, barDiameter]);
  const ropeRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, ropeDiameter]);
  const halfWidth: Measure = AutoMovieArchetypeMeasure.product([0.5, bedWidth]);
  const halfThick: Measure = AutoMovieArchetypeMeasure.product([0.5, bedThickness]);
  const halfBarHeight: Measure = AutoMovieArchetypeMeasure.product([0.5, bedWidth]);
  const negSwing: Measure = AutoMovieArchetypeMeasure.product([-1, swing]);
  const negAnchor: Measure = AutoMovieArchetypeMeasure.product([-1, anchorHeight]);

  const matter = (kind: AutoMovieArchetypeMatter.Kind, color: string) => ({
    ...(allocated ? AutoMovieArchetypeMatter.shared(kind) : AutoMovieArchetypeMatter.weighed(kind)),
    color,
  });

  const clothShape = (
    low: Measure,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeLoft, string> => ({
    type: "loft",
    outer: SECTIONS.map(([along, depth]) => {
      const x: Measure = AutoMovieArchetypeMeasure.product([along, bedLength]);
      const y: Measure = AutoMovieArchetypeMeasure.sum([
        negAnchor,
        AutoMovieArchetypeMeasure.difference(
          barHeight,
          AutoMovieArchetypeMeasure.product([depth, low]),
        ),
      ]);
      const under: Measure = AutoMovieArchetypeMeasure.difference(y, halfThick);
      const over: Measure = AutoMovieArchetypeMeasure.sum([y, halfThick]);
      const right: Measure = AutoMovieArchetypeMeasure.product([-1, halfWidth]);
      return [
        { x, y: under, z: right },
        { x, y: under, z: halfWidth },
        { x, y: over, z: halfWidth },
        { x, y: over, z: right },
      ];
    }),
  });
  const bedTopY = (low: Measure): Measure =>
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.sum([negAnchor, AutoMovieArchetypeMeasure.difference(barHeight, low)]),
      halfThick,
    ]);

  const rigPorts: Record<string, IAutoMoviePartLeaf.IPort> = {
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    hanger: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, anchorHeight, 0], out: [1, 0, 0], along: [0, 1, 0] },
    },
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};

  const swingPorts: Record<string, IAutoMoviePartLeaf.IPort> = {
    hanger: {
      accepts: "both",
      frame: { type: "facing", xyz: [0, 0, 0], out: [1, 0, 0], along: [0, 1, 0] },
    },
    origin: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  };
  const swingUses: Record<string, IAutoMoviePartUse> = {};
  const swingJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};

  const relBarY: Measure = AutoMovieArchetypeMeasure.difference(barHeight, anchorHeight);

  for (const [side, sign] of ENDS) {
    const postX: Measure = AutoMovieArchetypeMeasure.product([0.5 * sign, span]);
    const barX: Measure = AutoMovieArchetypeMeasure.product([0.5 * sign, bedLength]);
    rigPorts[`${side}Post`] = {
      accepts: "support",
      frame: { type: "facing", xyz: [postX, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    };
    const postLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({
      matter: matter("wood", colors.post),
      length: anchorHeight,
      radius: postRadius,
    });
    uses[`${side}Post`] = AutoMovieArchetypePart.use(postLeaf);
    joins[`${side}Post`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rig", `${side}Post`),
      AutoMovieArchetypePart.ref(`${side}Post`, "base"),
    );

    const barLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
      matter: matter("wood", colors.bar),
      from: [barX, relBarY, AutoMovieArchetypeMeasure.product([-1, halfBarHeight])],
      to: [barX, relBarY, halfBarHeight],
      radius: barRadius,
    });
    swingUses[`${side}Bar`] = AutoMovieArchetypePart.use(barLeaf);
    swingJoins[`${side}Bar`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("pivot", "origin"),
      AutoMovieArchetypePart.ref(`${side}Bar`, "base"),
    );

    build.ropes.forEach((across, index) => {
      const ropeLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
        matter: matter("fabric", colors.rope),
        from: [postX, 0, 0],
        to: [barX, relBarY, AutoMovieArchetypeMeasure.product([across, halfWidth])],
        radius: ropeRadius,
      });
      const key: string = `${side}Rope${index + 1}`;
      swingUses[key] = AutoMovieArchetypePart.use(ropeLeaf);
      swingJoins[key] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("pivot", "origin"),
        AutoMovieArchetypePart.ref(key, "base"),
      );
    });
  }

  const clothBase: Omit<IAutoMoviePartLeaf, "type" | "form"> = {
    element: {
      ...matter("fabric", colors.cloth),
      shape: clothShape(sag),
    },
    ports: {
      base: {
        accepts: "both",
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
      },
    },
    sites: {
      top: {
        frame: { type: "facing", xyz: [0, bedTopY(sag), 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: {
          type: "rectangle",
          width: AutoMovieArchetypeMeasure.product([0.5, bedLength]),
          depth: bedWidth,
        },
        material: "fabric",
      },
    },
  };
  const clothLeaf: IAutoMoviePartLeaf =
    params.laden !== undefined
      ? AutoMovieArchetypeFormMorph.part({
          part: clothBase,
          control: "load",
          rows: [
            { at: 0 },
            {
              at: 1,
              shape: clothShape(params.laden),
              sites: {
                top: [0, bedTopY(params.laden), 0],
              },
            },
          ],
        })
      : AutoMovieArchetypePart.leaf(clothBase);

  const swingRig = AutoMovieArchetypePart.frame(swingPorts);
  swingUses.pivot = AutoMovieArchetypePart.use(swingRig);
  swingUses.cloth = AutoMovieArchetypePart.use(clothLeaf);
  swingJoins.cloth = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("pivot", "origin"),
    AutoMovieArchetypePart.ref("cloth", "base"),
  );

  const cradle: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "pivot",
    uses: swingUses,
    joins: swingJoins,
    ports: { base: AutoMovieArchetypePart.ref("pivot", "hanger") },
    ...(params.laden === undefined ? {} : { controls: { load: AutoMovieArchetypePart.ref("cloth", "load") } }),
    sites: { top: AutoMovieArchetypePart.ref("cloth", "top") },
  });

  const rig = AutoMovieArchetypePart.frame(rigPorts);
  uses.rig = AutoMovieArchetypePart.use(rig);
  uses.cradle = AutoMovieArchetypePart.use(cradle);
  joins.hanger = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("rig", "hanger"),
    AutoMovieArchetypePart.ref("cradle", "base"),
    [negSwing, swing],
  );

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    controls: {
      hanger: { joint: "hanger" },
      ...(params.laden === undefined ? {} : { load: AutoMovieArchetypePart.ref("cradle", "load") }),
    },
    sites: { top: AutoMovieArchetypePart.ref("cradle", "top") },
  });
}
