import { PACKING_TOOLS_REFERENCE } from "./PACKING_TOOLS_REFERENCE";
import { PACKING_TOOLS_COLORS } from "./PACKING_TOOLS_COLORS";
import { PACKING_TOOLS_UNITS } from "./PACKING_TOOLS_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeFormMorph } from "../../../primitives/media/AutoMovieArchetypeFormMorph";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypePackingTools } from "../../../templates/props/tool/AutoMovieArchetypePackingTools";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A retractable box cutter or packing-tape dispenser with coupled unwinding roll thinning. */
export function declarePackingToolPart(
  params: AutoMovieArchetypePackingTools.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypePackingTools.REFERENCE = PACKING_TOOLS_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypePackingTools.COLORS = PACKING_TOOLS_COLORS;
  const units: typeof AutoMovieArchetypePackingTools.UNITS = PACKING_TOOLS_UNITS;
  const raw = params as Readonly<Record<string, unknown>>;
  const kind = (raw.kind as AutoMovieArchetypePackingTools.Kind | undefined) ?? "boxCutter";
  const row = reference[kind] as Readonly<Record<string, number>>;
  const colors = {
    ...(colorsInput[kind] as Readonly<Record<string, string>>),
    ...((raw.colors as Readonly<Record<string, string>> | undefined) ?? {}),
  };
  const get = (key: string): M => (raw[key] as M | undefined) ?? row[key] ?? 0;
  const opt = (key: string): M | undefined => raw[key] as M | undefined;
  const rawBuild = raw.build as Readonly<Record<string, unknown>> | undefined;
  const teeth = raw.teeth as number | undefined;
  const fixed: Record<string, number> = {};
  const extraUnits: Record<string, "" | "m"> = {};
  const limits: Record<string, ReturnType<typeof AutoMovieArchetypeDraw.limitCount<string>> | ReturnType<typeof AutoMovieArchetypeDraw.limitPositive<string>>> = {};
  if (teeth !== undefined) {
    extraUnits.teeth = "";
    fixed.teeth = teeth;
    limits.teeth = AutoMovieArchetypeDraw.limitCount(1, "Cutter blade has at least one tooth.");
  }
  if (rawBuild !== undefined) {
    for (const [k, v] of Object.entries(rawBuild)) {
      if (typeof v === "number") {
        extraUnits[`build_${k}`] = "";
        fixed[`build_${k}`] = v;
      }
    }
  }
  const same =
    Object.keys(row).every((key) => key === "mass" || raw[key] === undefined) &&
    raw.build === undefined &&
    raw.colors === undefined &&
    raw.teeth === undefined &&
    raw.handle === undefined;
  const kg = (raw.kg as number | undefined) ?? (same ? row.mass : undefined);
  const allocated = kg !== undefined;
  const matter = (name: string, color: string, density: number) => ({
    material: name,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const alongZ = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" } };
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {};
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const channels: AutoMovieArchetypeCoupling.IChannel[] = [];
  const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [];

  const boxFixed = (
    name: string,
    w: M,
    h: M,
    d: M,
    at: readonly [M, M, M],
    m: ReturnType<typeof matter>,
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): void => {
    ports[`${name}Mount`] = { frame: AutoMovieArchetypeLocalFrame.turns(at, []), accepts: "support" };
    const leaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: { ...m, shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: { frame: identity, accepts: "both" } },
      ...(drawing === undefined ? {} : { drawing }),
    });
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", `${name}Mount`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };

  if (kind === "boxCutter") {
    const bodyLength = get("bodyLength");
    const bodyWidth = get("bodyWidth");
    const bodyThickness = get("bodyThickness");
    const sliderTravel = get("sliderTravel");
    const sliderLength = get("sliderLength");
    const sliderWidth = get("sliderWidth");
    const sliderRise = get("sliderRise");
    const bladeLength = get("bladeLength");
    const bladeWidth = get("bladeWidth");
    const bladeThickness = get("bladeThickness");
    const cornerCut = opt("cornerCut");
    const channelHeight = opt("channelHeight");
    const slitWidth = opt("slitWidth");
    if (typeof channelHeight === "number") fixed.channelHeight = channelHeight;
    if (typeof slitWidth === "number") fixed.slitWidth = slitWidth;
    boxFixed(
      "body",
      bodyWidth,
      bodyThickness,
      bodyLength,
      [0, AutoMovieArchetypeMeasure.product([0.5, bodyThickness]), AutoMovieArchetypeMeasure.product([0.5, bodyLength])],
      matter("plastic", colors.body, 1050),
      cornerCut === undefined ? undefined : AutoMovieArchetypeFinish.eased({ edge: cornerCut }),
    );
    const bladeLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...matter("steel", colors.blade, 7850),
        shape: { type: "box", width: bladeWidth, height: bladeThickness, depth: bladeLength },
      },
      ports: { base: { frame: alongZ, accepts: "both" } },
    });
    const sliderLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...matter("plastic", colors.slider, 1050),
        shape: { type: "box", width: sliderWidth, height: sliderRise, depth: sliderLength },
      },
      ports: { base: { frame: alongZ, accepts: "both" } },
    });
    ports.bladeMount = {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.sum([bodyThickness, AutoMovieArchetypeMeasure.product([0.5, bladeThickness])]), AutoMovieArchetypeMeasure.product([0.5, bladeLength])],
        [{ axis: "x", degrees: 90 }],
      ),
      accepts: "support",
    };
    ports.sliderMount = {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.sum([bodyThickness, sliderRise]), AutoMovieArchetypeMeasure.product([0.5, bodyLength])],
        [{ axis: "x", degrees: 90 }],
      ),
      accepts: "support",
    };
    uses.blade = AutoMovieArchetypePart.use(bladeLeaf);
    uses.slider = AutoMovieArchetypePart.use(sliderLeaf);
    joins.bladeSlider = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("root", "sliderMount"),
      AutoMovieArchetypePart.ref("slider", "base"),
      [0, sliderTravel],
    );
    joins.blade = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("root", "bladeMount"),
      AutoMovieArchetypePart.ref("blade", "base"),
      [0, sliderTravel],
      { drive: "follower" },
    );
    couplings.push(
      AutoMovieArchetypeCoupling.follow({
        id: "bladeFollowsSlider",
        leader: "bladeSlider",
        follower: "blade",
      }, 1),
    );
    controls.bladeSlider = { joint: "bladeSlider" };
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([0.5, bodyLength])], [0, -1, 0], [0, 0, 1]),
      length: bodyLength,
      radius: AutoMovieArchetypeMeasure.product([0.5, bodyThickness]),
    });
    sites.bladeSliderPush = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.sum([bodyThickness, AutoMovieArchetypeMeasure.product([2, sliderRise])]), AutoMovieArchetypeMeasure.product([0.5, bodyLength])],
        [0, 1, 0],
        [0, 0, 1],
      ),
      width: sliderLength,
      depth: sliderWidth,
    });
    sites.tip = AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.sum([bodyThickness, AutoMovieArchetypeMeasure.product([0.5, bladeThickness])]), bladeLength],
        [],
      ),
    });
  } else {
    const handleLength = get("handleLength");
    const handleWidth = get("handleWidth");
    const handleDepth = get("handleDepth");
    const frameThickness = get("frameThickness");
    const rollDiameter = get("rollDiameter");
    const coreDiameter = get("coreDiameter");
    const rollWidth = get("rollWidth");
    const rollerDiameter = get("rollerDiameter");
    const rollerDrop = get("rollerDrop");
    const leadLength: M = opt("leadLength") ?? row.leadLength ?? 0.04;
    const tapeThickness = opt("tapeThickness");
    const cutterDepth: M = opt("cutterDepth") ?? row.cutterDepth ?? 0.012;
    const cutterThickness: M = opt("cutterThickness") ?? row.cutterThickness ?? 0.006;
    const axleDiameter = opt("axleDiameter");
    const pinDiameter = opt("pinDiameter");
    if (typeof tapeThickness === "number") fixed.tapeThickness = tapeThickness;
    boxFixed(
      "handle",
      handleWidth,
      handleLength,
      handleDepth,
      [0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0],
      matter("plastic", colors.handle, 1050),
    );
    boxFixed(
      "frame",
      handleWidth,
      handleLength,
      frameThickness,
      [0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), AutoMovieArchetypeMeasure.product([-0.5, handleDepth])],
      matter("plastic", colors.frame, 1050),
    );
    boxFixed(
      "cutter",
      rollWidth,
      cutterThickness,
      cutterDepth,
      [0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), AutoMovieArchetypeMeasure.product([-1, handleDepth])],
      matter("steel", colors.steel, 7850),
    );
    if (axleDiameter !== undefined) {
      const axleLeaf = AutoMovieArchetypeTurned.solid({
        matter: { material: "steel", color: colors.steel, weight: { type: "drawing" } },
        stations: [
          { y: AutoMovieArchetypeMeasure.product([-0.5, rollWidth]), radius: AutoMovieArchetypeMeasure.product([0.5, axleDiameter]) },
          { y: AutoMovieArchetypeMeasure.product([0.5, rollWidth]), radius: AutoMovieArchetypeMeasure.product([0.5, axleDiameter]) },
        ],
      });
      ports.axleMount = {
        frame: AutoMovieArchetypeLocalFrame.turns(
          [0, AutoMovieArchetypeMeasure.product([0.5, rollDiameter]), AutoMovieArchetypeMeasure.product([-1, rollDiameter])],
          [{ axis: "z", degrees: 90 }],
        ),
        accepts: "support",
      };
      uses.axle = AutoMovieArchetypePart.use(axleLeaf);
      joins.axle = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "axleMount"),
        AutoMovieArchetypePart.ref("axle", "base"),
      );
    }
    if (pinDiameter !== undefined) {
      const pinLeaf = AutoMovieArchetypeTurned.solid({
        matter: { material: "steel", color: colors.steel, weight: { type: "drawing" } },
        stations: [
          { y: AutoMovieArchetypeMeasure.product([-0.5, rollWidth]), radius: AutoMovieArchetypeMeasure.product([0.5, pinDiameter]) },
          { y: AutoMovieArchetypeMeasure.product([0.5, rollWidth]), radius: AutoMovieArchetypeMeasure.product([0.5, pinDiameter]) },
        ],
      });
      ports.pinMount = {
        frame: AutoMovieArchetypeLocalFrame.turns(
          [0, AutoMovieArchetypeMeasure.difference(rollDiameter, rollerDrop), AutoMovieArchetypeMeasure.product([-0.5, rollDiameter])],
          [{ axis: "z", degrees: 90 }],
        ),
        accepts: "support",
      };
      uses.pin = AutoMovieArchetypePart.use(pinLeaf);
      joins.pin = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "pinMount"),
        AutoMovieArchetypePart.ref("pin", "base"),
      );
    }
    const axleFrame = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "z", degrees: 90 }]);
    const unwindSpec = AutoMovieArchetypeCoupling.unwind(
      { id: "unwoundLoss", leader: "unwound", follower: "thinned" },
      {
        full: AutoMovieArchetypeMeasure.product([0.5, rollDiameter]),
        core: AutoMovieArchetypeMeasure.product([0.5, coreDiameter]),
        retained: 0,
        unit: "share",
      },
    );
    // Tape roll thins from full rollDiameter down to coreDiameter as thinned goes 0 -> unwindSpec.most.
    const rollLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeFormMorph.part({
      part: {
        element: {
          ...matter("plastic", colors.roll, 1000),
          shape: { type: "box", width: rollWidth, height: rollDiameter, depth: rollDiameter },
        },
        ports: { base: { frame: axleFrame, accepts: "both" } },
      },
      control: "thinned",
      follows: { solid: true, ports: true, mass: "kept" },
      rows: [
        { at: 0 },
        {
          at: unwindSpec.most,
          shape: { type: "box", width: rollWidth, height: coreDiameter, depth: coreDiameter },
        },
      ],
    });
    const rollerLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...matter("rubber", colors.roller, 1100),
        shape: { type: "box", width: rollWidth, height: rollerDiameter, depth: rollerDiameter },
      },
      ports: { base: { frame: axleFrame, accepts: "both" } },
    });
    ports.rollMount = {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.product([0.5, rollDiameter]), AutoMovieArchetypeMeasure.product([-1, rollDiameter])],
        [{ axis: "z", degrees: 90 }],
      ),
      accepts: "support",
    };
    ports.rollerMount = {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.difference(rollDiameter, rollerDrop), AutoMovieArchetypeMeasure.product([-0.5, rollDiameter])],
        [{ axis: "z", degrees: 90 }],
      ),
      accepts: "support",
    };
    uses.roll = AutoMovieArchetypePart.use(rollLeaf);
    uses.roller = AutoMovieArchetypePart.use(rollerLeaf);
    joins.roller = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", "rollerMount"),
      AutoMovieArchetypePart.ref("roller", "base"),
      "endless",
    );
    joins.tapeRoll = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", "rollMount"),
      AutoMovieArchetypePart.ref("roll", "base"),
      "endless",
      { drive: "follower" },
    );
    channels.push(
      AutoMovieArchetypeCoupling.channel({
        id: "unwound",
        unit: "share",
        range: { least: 0, most: 1 },
        rest: 0,
      }),
    );
    couplings.push(
      AutoMovieArchetypeCoupling.follow({
        id: "tapeRollFollows",
        leader: "roller",
        follower: "tapeRoll",
      }, -1),
      unwindSpec.coupling,
    );
    controls.roller = { joint: "roller" };
    controls.tapeRoll = { joint: "tapeRoll" };
    controls.unwound = { channel: "unwound" };
    controls.thinned = AutoMovieArchetypePart.ref("roll", "thinned");
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0], [0, 0, -1], [0, 1, 0]),
      length: handleLength,
      radius: AutoMovieArchetypeMeasure.product([0.5, handleWidth]),
    });
    sites.cutterEdge = AutoMovieArchetypeContact.edge({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), AutoMovieArchetypeMeasure.product([-1, handleDepth])], [0, 0, 1], [0, 1, 0]),
      length: rollWidth,
    });
    sites.tapeLead = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([-1, handleDepth])], [0, 0, 1], [0, 1, 0]),
      width: rollWidth,
      depth: leadLength,
    });
  }
  const root = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    controls,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("root", name)])),
    ...(channels.length > 0 || couplings.length > 0
      ? { rig: { ...(channels.length > 0 ? { channels } : {}), ...(couplings.length > 0 ? { couplings } : {}) } }
      : {}),
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "packingTool",
      units: { ...units, ...extraUnits },
      ...(Object.keys(fixed).length > 0 ? { fixed } : {}),
      ...(Object.keys(limits).length > 0 ? { limits } : {}),
      choices: { kind: { value: kind, options: { boxCutter: {}, packingTapeDispenser: {} } } },
    }),
  });
}
