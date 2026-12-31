import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeStream } from "../../../primitives/media/AutoMovieArchetypeStream";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypeKitchenSink } from "../../../templates/architecture/AutoMovieArchetypeKitchenSink";
import { KITCHEN_SINK_CONSTANTS } from "./KITCHEN_SINK_CONSTANTS";
const { KITCHEN_SINK_BANDS, KITCHEN_SINK_COLORS, KITCHEN_SINK_REFERENCE, KITCHEN_SINK_UNITS } = KITCHEN_SINK_CONSTANTS;

type Dimension = AutoMovieArchetypeKitchenSink.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const SHEET_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.03 });
const TAP_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.9, 0],
    [1, 0.05],
    [1, 0.95],
    [0.9, 1],
  ],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function solidLeaf(
  shape: Shape,
  material: string,
  color: string,
  share: number,
  drawing?: IAutoMoviePartLeaf["drawing"],
  extraPorts?: Readonly<Record<string, IAutoMoviePartPort>>,
  sites?: Readonly<Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>>>,
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, material, color, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" }, ...extraPorts },
    ...(sites === undefined ? {} : { sites }),
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Private pure two-layer declaration of a kitchen sink worktop, bowl, cabinet and mixer tap. */
export function declareKitchenSinkPart(
  params: AutoMovieArchetypeKitchenSink.IPartParams = {},
): IAutoMoviePartAssembly {
  const r = KITCHEN_SINK_REFERENCE;
  const colors = { ...KITCHEN_SINK_COLORS, ...params.colors };
  const drawings = params.drawings;

  const width: M = params.width ?? 0.686;
  const depth: M = params.depth ?? 0.635;
  const rim: M = params.rim ?? 0.914;
  const bowlWidth: M = params.bowlWidth ?? 0.54;
  const bowlDepth: M = params.bowlDepth ?? 0.4;
  const basinDepth: M = params.basinDepth ?? 0.241;
  const worktop: M = params.worktop ?? r.worktop;
  const panel: M = params.panel ?? r.panel;
  const knee: M = params.knee ?? r.knee;
  const floorThickness: M = params.floorThickness ?? r.floorThickness;
  const tapHeight: M = params.tapHeight ?? r.tapHeight;
  const spoutLength: M = params.spoutLength ?? r.spoutLength;
  const spoutDrop: M = params.spoutDrop ?? r.spoutDrop;
  const spoutDiameter: M = params.spoutDiameter ?? r.spoutDiameter;
  const bodyDiameter: M = params.bodyDiameter ?? r.bodyDiameter;
  const handleLength: M = params.handleLength ?? r.handleLength;
  const handleDiameter: M = params.handleDiameter ?? r.handleDiameter;
  const handleLift: M = params.handleLift ?? r.handleLift;
  const handleTurn: M = params.handleTurn ?? r.handleTurn;
  const streamRate: M = params.streamRate ?? r.streamRate;
  const mass: M = params.mass ?? r.mass;

  const cabH: M = diff(rim, worktop);
  const cabD: M = diff(depth, knee);
  const cabZ: M = mul([-0.5, knee]);
  const topY: M = diff(rim, mul([0.5, worktop]));
  const bowlFloorY: M = diff(rim, basinDepth);
  const bowlCenterY: M = diff(rim, mul([0.5, basinDepth]));
  const bodyRadius: M = mul([0.5, bodyDiameter]);
  const spoutRadius: M = mul([0.5, spoutDiameter]);
  const handleRadius: M = mul([0.5, handleDiameter]);
  const tapZ: M = mul([-0.5, sum([mul([0.5, depth]), mul([0.5, bowlDepth])])]);
  const spoutY: M = sum([rim, tapHeight, mul([-0.5, spoutDrop])]);
  const mouthZ: M = sum([tapZ, spoutLength]);
  const mouthY: M = diff(sum([rim, tapHeight]), spoutDrop);

  const edgeSite = AutoMovieArchetypeContact.ledge({ length: width, thickness: worktop, frame: place([0, rim, mul([0.5, depth])], [0, 1, 0], [1, 0, 0]) });
  const bowlSite = AutoMovieArchetypeContact.pad({ width: bowlWidth, depth: bowlDepth, frame: place([0, rim, 0], [0, 1, 0], [1, 0, 0]) });
  const mouthSite = AutoMovieArchetypeContact.mouth({ radius: spoutRadius, frame: place([0, mouthY, mouthZ], [0, -1, 0], [1, 0, 0]) });
  const handleSite = AutoMovieArchetypeContact.grip({ length: handleLength, radius: handleRadius, frame: place([0, 0, mul([0.5, handleLength])], [0, 0, 1], [1, 0, 0]) });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    cabinetBack: { frame: place([0, mul([0.5, cabH]), sum([cabZ, mul([-0.5, cabD]), mul([0.5, panel])])]), accepts: "support" },
    cabinetLeft: { frame: place([diff(mul([-0.5, width]), mul([-0.5, panel])), mul([0.5, cabH]), cabZ]), accepts: "support" },
    cabinetRight: { frame: place([diff(mul([0.5, width]), mul([0.5, panel])), mul([0.5, cabH]), cabZ]), accepts: "support" },
    cabinetFloor: { frame: place([0, mul([0.5, panel]), cabZ]), accepts: "support" },
    worktop: { frame: place([0, topY, 0], [0, -1, 0], [1, 0, 0]), accepts: "support" },
    bowlFloor: { frame: place([0, diff(bowlFloorY, mul([0.5, floorThickness])), 0]), accepts: "support" },
    bowlFront: { frame: place([0, bowlCenterY, sum([mul([0.5, bowlDepth]), mul([0.5, floorThickness])])]), accepts: "support" },
    bowlBack: { frame: place([0, bowlCenterY, diff(mul([-0.5, bowlDepth]), mul([0.5, floorThickness]))]), accepts: "support" },
    bowlLeft: { frame: place([diff(mul([-0.5, bowlWidth]), mul([0.5, floorThickness])), bowlCenterY, 0]), accepts: "support" },
    bowlRight: { frame: place([sum([mul([0.5, bowlWidth]), mul([0.5, floorThickness])]), bowlCenterY, 0]), accepts: "support" },
    tapBody: { frame: place([0, rim, tapZ]), accepts: "support" },
    spout: { frame: place([0, spoutY, sum([tapZ, mul([0.5, spoutLength])])], [0, 0, 1], [1, 0, 0]), accepts: "support" },
    tapTurn: { frame: place([0, sum([rim, tapHeight]), tapZ], [0, 1, 0], [1, 0, 0]), accepts: "support" },
    edge: { frame: edgeSite.frame, accepts: "support" },
    bowl: { frame: bowlSite.frame, accepts: "support" },
    mouth: { frame: mouthSite.frame, accepts: "support" },
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, { edge: edgeSite, bowl: bowlSite, mouth: mouthSite })),
    cabinetBack: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height: cabH, depth: panel }, "wood", colors.cabinet, 3, drawings?.cabinetBack ?? SHEET_DRAWING)),
    cabinetLeft: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: panel, height: cabH, depth: cabD }, "wood", colors.cabinet, 2, drawings?.cabinetLeft ?? SHEET_DRAWING)),
    cabinetRight: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: panel, height: cabH, depth: cabD }, "wood", colors.cabinet, 2, drawings?.cabinetRight ?? SHEET_DRAWING)),
    cabinetFloor: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height: panel, depth: cabD }, "wood", colors.cabinet, 2, drawings?.cabinetFloor ?? SHEET_DRAWING)),
    worktop: AutoMovieArchetypePart.use(
      solidLeaf(
        { type: "extrusion", outer: AutoMovieArchetypeOutline.rectangle({ width, height: depth }), holes: [AutoMovieArchetypeOutline.rectangle({ width: bowlWidth, height: bowlDepth })], depth: worktop },
        "stone",
        colors.worktop,
        4,
        drawings?.worktop ?? SHEET_DRAWING,
      ),
    ),
    bowlFloor: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: bowlWidth, height: floorThickness, depth: bowlDepth }, "stainlessSteel", colors.bowl, 0.8)),
    bowlFront: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: bowlWidth, height: basinDepth, depth: floorThickness }, "stainlessSteel", colors.bowl, 0.5)),
    bowlBack: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: bowlWidth, height: basinDepth, depth: floorThickness }, "stainlessSteel", colors.bowl, 0.5)),
    bowlLeft: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: floorThickness, height: basinDepth, depth: bowlDepth }, "stainlessSteel", colors.bowl, 0.4)),
    bowlRight: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: floorThickness, height: basinDepth, depth: bowlDepth }, "stainlessSteel", colors.bowl, 0.4)),
    tapBody: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: 0, outer: bodyRadius }, { y: tapHeight, outer: bodyRadius }] }, "stainlessSteel", colors.fittings, 0.5, drawings?.tapBody ?? TAP_DRAWING)),
    spout: AutoMovieArchetypePart.use(solidLeaf({ type: "tube", stations: [{ y: mul([-0.5, spoutLength]), outer: spoutRadius }, { y: mul([0.5, spoutLength]), outer: spoutRadius }] }, "stainlessSteel", colors.fittings, 0.3, drawings?.spout ?? TAP_DRAWING)),
    tapHead: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ origin: { frame: place([0, 0, 0]), accepts: "base" }, lift: { frame: place([0, 0, 0], [1, 0, 0], [0, 1, 0]), accepts: "support" } })),
    lever: AutoMovieArchetypePart.use(
      solidLeaf(
        { type: "tube", stations: [{ y: 0, outer: handleRadius }, { y: handleLength, outer: handleRadius }] },
        "stainlessSteel",
        colors.lever,
        0.2,
        drawings?.lever ?? TAP_DRAWING,
        { handle: { frame: handleSite.frame, accepts: "support" } },
        { handle: handleSite },
      ),
    ),
  };

  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    cabinetBack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "cabinetBack"), AutoMovieArchetypePart.ref("cabinetBack", "origin")),
    cabinetLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "cabinetLeft"), AutoMovieArchetypePart.ref("cabinetLeft", "origin")),
    cabinetRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "cabinetRight"), AutoMovieArchetypePart.ref("cabinetRight", "origin")),
    cabinetFloor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "cabinetFloor"), AutoMovieArchetypePart.ref("cabinetFloor", "origin")),
    worktop: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "worktop"), AutoMovieArchetypePart.ref("worktop", "origin")),
    bowlFloor: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "bowlFloor"), AutoMovieArchetypePart.ref("bowlFloor", "origin")),
    bowlFront: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "bowlFront"), AutoMovieArchetypePart.ref("bowlFront", "origin")),
    bowlBack: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "bowlBack"), AutoMovieArchetypePart.ref("bowlBack", "origin")),
    bowlLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "bowlLeft"), AutoMovieArchetypePart.ref("bowlLeft", "origin")),
    bowlRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "bowlRight"), AutoMovieArchetypePart.ref("bowlRight", "origin")),
    tapBody: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "tapBody"), AutoMovieArchetypePart.ref("tapBody", "origin")),
    spout: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "spout"), AutoMovieArchetypePart.ref("spout", "origin")),
    tapTurn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "tapTurn"), AutoMovieArchetypePart.ref("tapHead", "origin"), [mul([-1, handleTurn]), handleTurn]),
    handleLift: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("tapHead", "lift"), AutoMovieArchetypePart.ref("lever", "origin"), [0, handleLift]),
  };

  const hasStream = params.stream === true || (typeof params.stream === "object" && params.stream !== null);
  if (hasStream) {
    const customStream = typeof params.stream === "object" && params.stream !== null ? params.stream : undefined;
    uses.water = AutoMovieArchetypePart.use(
      AutoMovieArchetypeStream.part({
        flow: customStream?.flow ?? streamRate,
        speed: customStream?.speed ?? 1.2,
        falls: customStream?.falls ?? basinDepth,
        look: { material: customStream?.material ?? "water" },
      }),
    );
    joins.water = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "mouth"), AutoMovieArchetypePart.ref("water", "base"));
  }

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({
    width, depth, rim, bowlWidth, bowlDepth, basinDepth, worktop, panel, knee,
    floorThickness, tapHeight, spoutLength, spoutDrop, spoutDiameter, bodyDiameter,
    handleLength, handleDiameter, handleLift, handleTurn, streamRate, mass,
  })) {
    if (typeof v === "number") numeric[k] = v;
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "kitchenSink",
      units: KITCHEN_SINK_UNITS,
      bands: KITCHEN_SINK_BANDS,
      fixed: numeric,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "Kitchen sink worktop width."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "Kitchen sink worktop depth."),
        rim: AutoMovieArchetypeDraw.limitPositive("m", "Kitchen sink rim height."),
        bowlWidth: AutoMovieArchetypeDraw.limitPositive("m", "Bowl inner width."),
        bowlDepth: AutoMovieArchetypeDraw.limitPositive("m", "Bowl inner depth."),
        basinDepth: AutoMovieArchetypeDraw.limitPositive("m", "Bowl basin depth."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Kitchen sink mass."),
      },
    }),
    uses,
    joins,
    controls: {
      tapTurn: { joint: "tapTurn" },
      handleLift: { joint: "handleLift" },
      ...(hasStream ? { pouring: AutoMovieArchetypePart.ref("water", "pouring") } : {}),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      edge: AutoMovieArchetypePart.ref("body", "edge"),
      bowl: AutoMovieArchetypePart.ref("body", "bowl"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      handle: AutoMovieArchetypePart.ref("lever", "handle"),
    },
    sites: {
      edge: AutoMovieArchetypePart.ref("body", "edge"),
      bowl: AutoMovieArchetypePart.ref("body", "bowl"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      handle: AutoMovieArchetypePart.ref("lever", "handle"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}
