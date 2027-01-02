import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a kendo men helmet with dome shell, counted face grille bars, shoulder flaps and throat flap. */
export function declareKendoMenPart(input: {
  readonly width?: M;
  readonly height?: M;
  readonly depth?: M;
  readonly padThickness?: M;
  readonly crownHeight?: M;
  readonly grilleHeight?: M;
  readonly grilleBulge?: M;
  readonly barDiameter?: M;
  readonly throatWidth?: M;
  readonly throatSwing?: M;
  readonly shoulderLength?: M;
  readonly shoulderDepth?: M;
  readonly shoulderSpread?: M;
  readonly shoulderSwing?: M;
  readonly bars?: number;
  readonly massKg?: M;
  readonly pressed?: IAutoMovieRigMaterial.IPressed;
  readonly colors?: Readonly<Partial<Record<"grille" | "pad", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.24;
  const height = input.height ?? 0.3;
  const depth = input.depth ?? 0.26;
  const pad = input.padThickness ?? 0.02;
  const crown = input.crownHeight ?? AutoMovieArchetypeMeasure.product([0.4, height]);
  const grilleHeight = input.grilleHeight ?? AutoMovieArchetypeMeasure.product([0.4, height]);
  const bulge = input.grilleBulge ?? AutoMovieArchetypeMeasure.product([0.15, depth]);
  const barDiameter = input.barDiameter ?? 0.005;
  const throatWidth = input.throatWidth ?? AutoMovieArchetypeMeasure.product([0.4, width]);
  const throatSwing = input.throatSwing ?? 30;
  const shoulderLength = input.shoulderLength ?? AutoMovieArchetypeMeasure.product([2 / 3, height]);
  const shoulderDepth = input.shoulderDepth ?? AutoMovieArchetypeMeasure.product([0.4, depth]);
  const shoulderSpread = input.shoulderSpread ?? 35;
  const shoulderSwing = input.shoulderSwing ?? 55;
  const stated = input.bars ?? 14;
  const bars: IAutoMovieModelDeclaration.IQuantity<string> = { dimension: "{bar.count}" };
  const massKg = input.massKg ?? 1.2;
  const colors = { grille: "#a7abb0", pad: "#27304a", ...input.colors };

  const bar = AutoMovieArchetypeMeasure.product([0.5, barDiameter]);
  const brow = AutoMovieArchetypeMeasure.difference(height, crown);
  const chin = AutoMovieArchetypeMeasure.difference(brow, grilleHeight);
  const middle = AutoMovieArchetypeMeasure.product([-0.5, bulge]);
  const front = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, depth]), bar);
  const beside = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, width]), bar);
  const step = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(1, bars), grilleHeight]);
  const throatHeight = AutoMovieArchetypeMeasure.difference(chin, bar);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const shell = AutoMovieArchetypeTurned.dome({
    matter: { material: "fabric", color: colors.pad, weight: { type: "allocated" } },
    radii: {
      x: AutoMovieArchetypeMeasure.product([0.5, width]),
      y: crown,
      z: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(depth, bulge)]),
    },
    wall: pad,
    latitude: { from: 0, to: 90 },
    by: "middle",
  });

  const strut = (
    from: { readonly x?: M; readonly y?: M; readonly z?: M },
    to: { readonly x?: M; readonly y?: M; readonly z?: M },
  ) => AutoMovieArchetypePart.leaf({
    element: {
      material: "steel",
      color: colors.grille,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: bar,
        from: { part: null, offset: from },
        to: { part: null, offset: to },
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
    drawing: SPORT_DRAWINGS.bar,
  });

  const sideBarLeft = strut({ x: beside, y: chin, z: middle }, { x: beside, y: brow, z: middle });
  const sideBarRight = strut(
    { x: AutoMovieArchetypeMeasure.product([-1, beside]), y: chin, z: middle },
    { x: AutoMovieArchetypeMeasure.product([-1, beside]), y: brow, z: middle },
  );
  const middleBar = strut(
    { y: chin, z: front },
    { y: AutoMovieArchetypeMeasure.difference(brow, step), z: front },
  );
  const grille = AutoMovieArchetypePart.leaf({
    element: {
      material: "steel",
      color: colors.grille,
      weight: { type: "allocated" },
      shape: {
        type: "path",
        radius: bar,
        points: [{
          center: { x: 0, y: 0 },
          radii: { x: beside, y: AutoMovieArchetypeMeasure.difference(front, middle) },
          from: 0,
          to: 180,
        }],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const throatBase = AutoMovieArchetypeLocalFrame.quaternion(
    [0, AutoMovieArchetypeMeasure.product([0.5, throatHeight]), AutoMovieArchetypeMeasure.product([-0.5, pad])],
    SPORT_FRAMES.Y_TO_POS_X,
  );
  const tsukiSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, 0, AutoMovieArchetypeMeasure.product([0.5, pad])],
      SPORT_FRAMES.Y_TO_POS_Z,
    ),
    shape: { type: "pad", width: throatWidth, depth: throatHeight },
  });
  const throatFlap = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated" },
      shape: { type: "box", width: throatWidth, height: throatHeight, depth: pad },
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(throatBase, "both"),
      tsuki: AutoMovieArchetypeLocalFrame.port(tsukiSite.frame, "support"),
    },
    sites: { tsuki: tsukiSite },
    drawing: SPORT_DRAWINGS.kendoMenThroat,
  });

  const wearSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.difference(height, pad), middle],
      SPORT_FRAMES.Y_TO_NEG_Y,
    ),
  });
  const menSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, height, middle], []),
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    mount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    shellMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, brow, middle], []), "support"),
    throatMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(
        [0, throatHeight, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, depth]), pad)],
        SPORT_FRAMES.Y_TO_POS_X,
      ),
      "both",
    ),
    wear: AutoMovieArchetypeLocalFrame.port(wearSite.frame, "support"),
    men: AutoMovieArchetypeLocalFrame.port(menSite.frame, "support"),
  };

  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    shell: AutoMovieArchetypePart.use(shell),
    sideBarLeft: AutoMovieArchetypePart.use(sideBarLeft),
    sideBarRight: AutoMovieArchetypePart.use(sideBarRight),
    throatFlap: AutoMovieArchetypePart.use(throatFlap),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed> | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    shell: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shellMount"), AutoMovieArchetypePart.ref("shell", "base")),
    sideBarLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("sideBarLeft", "base")),
    sideBarRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("sideBarRight", "base")),
    throat: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "throatMount"), AutoMovieArchetypePart.ref("throatFlap", "base"), [0, throatSwing]),
  };

  for (const { name, side } of [
    { name: "Left", side: 1 },
    { name: "Right", side: -1 },
  ] as const) {
    const hingeX = AutoMovieArchetypeMeasure.product([side * 0.5, width]);
    const hingeZ = AutoMovieArchetypeMeasure.difference(middle, bar);
    const angle = AutoMovieArchetypeMeasure.product([side, shoulderSpread]);
    const flap = AutoMovieArchetypePart.leaf({
      element: {
        material: "fabric",
        color: colors.pad,
        weight: { type: "allocated" },
        shape: { type: "box", width: pad, height: shoulderLength, depth: shoulderDepth },
      },
      ports: {
        base: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.turns(
            [
              AutoMovieArchetypeMeasure.product([side * 0.5, pad]),
              AutoMovieArchetypeMeasure.product([0.5, shoulderLength]),
              AutoMovieArchetypeMeasure.product([0.5, shoulderDepth]),
            ],
            [
              { axis: "z", degrees: AutoMovieArchetypeMeasure.difference(0, angle) },
              { axis: "x", degrees: side > 0 ? 90 : -90 },
            ],
          ),
          "both",
        ),
      },
      drawing: SPORT_DRAWINGS.kendoMenShoulder,
    });
    const useName = `shoulder${name}`;
    const portName = `shoulder${name}Mount`;
    framePorts[portName] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(
        [hingeX, brow, hingeZ],
        side > 0 ? SPORT_FRAMES.Y_TO_POS_Z : SPORT_FRAMES.Y_TO_NEG_Z,
      ),
      "both",
    );
    uses[useName] = AutoMovieArchetypePart.use(flap);
    joins[`lift${name}`] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("frame", portName),
      AutoMovieArchetypePart.ref(useName, "base"),
      [AutoMovieArchetypeMeasure.difference(0, shoulderSpread), shoulderSwing],
    );
  }

  const frame = AutoMovieArchetypePart.frame(framePorts, { wear: wearSite, men: menSite });
  const grilleY = AutoMovieArchetypeMeasure.sum([chin, AutoMovieArchetypeMeasure.product([{ dimension: "{bar}" }, step])]);
  const grilleAt = AutoMovieArchetypeLocalFrame.quaternion([0, grilleY, middle], SPORT_FRAMES.Y_TO_POS_Z);

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
    joins,
    groups: [{
      index: "bar",
      count: { name: "bars", value: stated, least: 2, reason: "The central upright joins two bars." },
      atFirst: {
        uses: { middleBar: AutoMovieArchetypePart.use(middleBar) },
        joins: {
          middleBar: AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("frame", "mount"),
            AutoMovieArchetypePart.ref("middleBar", "base"),
          ),
        },
      },
      each: {
        childPorts: { frame: { "grilleMount{bar}": AutoMovieArchetypeLocalFrame.port(grilleAt, "support") } },
        uses: { "grille{bar}": AutoMovieArchetypePart.use(grille) },
        joins: {
          "grille{bar}": AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("frame", "grilleMount{bar}"),
            AutoMovieArchetypePart.ref("grille{bar}", "base"),
          ),
        },
      },
    }],
    controls: {
      throat: { joint: "throat" },
      liftLeft: { joint: "liftLeft" },
      liftRight: { joint: "liftRight" },
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      wear: AutoMovieArchetypePart.ref("frame", "wear"),
      men: AutoMovieArchetypePart.ref("frame", "men"),
      tsuki: AutoMovieArchetypePart.ref("throatFlap", "tsuki"),
    },
    sites: {
      wear: AutoMovieArchetypePart.ref("frame", "wear"),
      men: AutoMovieArchetypePart.ref("frame", "men"),
      tsuki: AutoMovieArchetypePart.ref("throatFlap", "tsuki"),
    },
    totalKg: massKg,
    ...(input.pressed === undefined ? {} : { rig: { materials: [{ id: "fabric", pressed: input.pressed }] } }),
  });
}
