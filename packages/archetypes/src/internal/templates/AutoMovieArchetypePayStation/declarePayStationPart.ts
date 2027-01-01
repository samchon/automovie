import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import type { AutoMovieArchetypePayStation } from "../../../templates/architecture/AutoMovieArchetypePayStation";
import { PAY_STATION_CONSTANTS } from "./PAY_STATION_CONSTANTS";
const { PAY_STATION_BANDS, PAY_STATION_BUILD, PAY_STATION_COLORS, PAY_STATION_REFERENCE, PAY_STATION_UNITS } = PAY_STATION_CONSTANTS;

type Dimension = AutoMovieArchetypePayStation.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const CAB_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.03 });
const BUTTON_DRAWING = AutoMovieArchetypeFinish.turned({ meridian: [[1, 0], [1, 0.8], [0.8, 1], [0, 1]] });
const BUTTONS = ["keyPlus", "keyMinus", "keyCancel", "keyOk"] as const;
const SLOTS = ["coinSlot", "cardReader", "ticket"] as const;

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function solidLeaf(shape: Shape, material: string, color: string, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, material, color, weight: { type: "allocated", share: 1 } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

/** Declare a parking pay station with raised head, display, buttons and slots. */
export function declarePayStationPart(params: AutoMovieArchetypePayStation.IPartParams = {}): IAutoMoviePartAssembly {
  const sizes = params.sizes ?? "published";
  const build = {
    ...PAY_STATION_BUILD,
    ...params.build,
    head: { ...PAY_STATION_BUILD.head, ...params.build?.head },
    display: { ...PAY_STATION_BUILD.display, ...params.build?.display },
    button: { ...PAY_STATION_BUILD.button, ...params.build?.button },
    buttons: { ...PAY_STATION_BUILD.buttons, ...params.build?.buttons },
    slots: { ...PAY_STATION_BUILD.slots, ...params.build?.slots },
  };
  const { spacer, head, pocket, display, button } = build;
  const colors = { ...PAY_STATION_COLORS, ...params.colors };

  const width: M = params.width ?? PAY_STATION_BANDS.width!.value;
  const height: M = params.height ?? PAY_STATION_BANDS.height!.value;
  const depth: M = params.depth ?? PAY_STATION_BANDS.depth!.value;
  const mass: M = params.mass ?? PAY_STATION_REFERENCE.mass;

  const halfW: M = mul([0.5, width]);
  const halfH: M = mul([0.5, height]);
  const halfD: M = mul([0.5, depth]);
  const headFaceZ: M = mul([0.5, head.depth]);
  const headBackDepth: M = diff(head.depth, pocket);
  const middleY = (dy: number): M => sum([height, spacer, mul([0.5, head.height]), dy]);
  const displayDepth: M = diff(pocket, display.recess);
  const displayFrontZ: M = diff(headFaceZ, display.recess);

  const bodySites: Record<string, ReturnType<typeof AutoMovieArchetypeContact.of>> = {
    front: AutoMovieArchetypeContact.pad({ width, depth: height, frame: place([0, halfH, halfD], [0, 0, 1], [1, 0, 0]) }),
    side: AutoMovieArchetypeContact.pad({ width: depth, depth: height, frame: place([halfW, halfH, 0], [1, 0, 0], [0, 0, -1]) }),
    face: AutoMovieArchetypeContact.pad({ width: display.width, depth: display.height, frame: place([display.x, middleY(display.y), displayFrontZ], [0, 0, 1], [1, 0, 0]) }),
  };
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    cabinet: { frame: place([0, halfH, 0]), accepts: "support" },
    spacer: { frame: place([0, sum([height, mul([0.5, spacer])]), 0]), accepts: "support" },
    head: { frame: place([0, middleY(0), diff(mul([0.5, headBackDepth]), headFaceZ)]), accepts: "support" },
    "head-front": { frame: place([0, middleY(0), diff(headFaceZ, mul([0.5, pocket]))]), accepts: "support" },
    display: { frame: place([display.x, middleY(display.y), diff(displayFrontZ, mul([0.5, displayDepth]))]), accepts: "support" },
    front: { frame: bodySites.front.frame, accepts: "support" },
    side: { frame: bodySites.side.frame, accepts: "support" },
    face: { frame: bodySites.face.frame, accepts: "support" },
  };
  const headHoles = [display, ...SLOTS.map((id) => build.slots[id])].map(({ x, y, width: w, height: h }) =>
    AutoMovieArchetypeOutline.rectangle({ width: w, height: h, middle: [x, y] }),
  );
  const uses: Record<string, IAutoMoviePartUse> = {
    cabinet: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height, depth }, "composite", colors.cabinet, CAB_DRAWING)),
    spacer: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width, height: spacer, depth }, "composite", colors.cabinet, CAB_DRAWING)),
    head: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: head.width, height: head.height, depth: headBackDepth }, "composite", colors.cabinet, CAB_DRAWING)),
    "head-front": AutoMovieArchetypePart.use(
      solidLeaf({ type: "extrusion", outer: AutoMovieArchetypeOutline.rectangle({ width: head.width, height: head.height }), holes: headHoles, depth: pocket }, "composite", colors.cabinet),
    ),
    display: AutoMovieArchetypePart.use(solidLeaf({ type: "box", width: display.width, height: display.height, depth: displayDepth }, "glass", colors.display)),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    cabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "cabinet"), AutoMovieArchetypePart.ref("cabinet", "origin")),
    spacer: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "spacer"), AutoMovieArchetypePart.ref("spacer", "origin")),
    head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "head"), AutoMovieArchetypePart.ref("head", "origin")),
    "head-front": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "head-front"), AutoMovieArchetypePart.ref("head-front", "origin")),
    display: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "display"), AutoMovieArchetypePart.ref("display", "origin")),
  };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("frame", "base"),
    front: AutoMovieArchetypePart.ref("frame", "front"),
    side: AutoMovieArchetypePart.ref("frame", "side"),
    face: AutoMovieArchetypePart.ref("frame", "face"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    front: AutoMovieArchetypePart.ref("frame", "front"),
    side: AutoMovieArchetypePart.ref("frame", "side"),
    face: AutoMovieArchetypePart.ref("frame", "face"),
  };
  const controls: Record<string, { readonly joint: string }> = {};

  for (const id of SLOTS) {
    const s = build.slots[id];
    const site = AutoMovieArchetypeContact.point({ frame: place([s.x, middleY(s.y), headFaceZ], [0, 0, 1], [1, 0, 0]) });
    bodySites[id] = site;
    framePorts[id] = { frame: site.frame, accepts: "support" };
    ports[id] = AutoMovieArchetypePart.ref("frame", id);
    sites[id] = AutoMovieArchetypePart.ref("frame", id);
  }
  for (const id of BUTTONS) {
    const b = build.buttons[id];
    const y: M = middleY(b.y);
    const frontZ: M = sum([headFaceZ, button.proud]);
    const faceSite = AutoMovieArchetypeContact.round({ radius: button.radius, frame: place([0, button.proud, 0], [0, 1, 0], [1, 0, 0]) });
    const faceSiteName = `${id}Face`;
    const capAssembly = AutoMovieArchetypePart.assemble({
      base: "mount",
      uses: {
        mount: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ press: { frame: place([0, 0, 0], [0, 0, -1], [1, 0, 0]), accepts: "both" } })),
        cap: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.leaf({
            element: { shape: { type: "tube", stations: [{ y: 0, outer: button.radius }, { y: button.proud, outer: button.radius }] }, material: "composite", color: colors.button, weight: { type: "allocated", share: 1 } },
            ports: { origin: { frame: place([0, button.proud, 0], [0, -1, 0], [1, 0, 0]), accepts: "base" }, [faceSiteName]: { frame: faceSite.frame, accepts: "support" } },
            sites: { [faceSiteName]: faceSite },
            drawing: BUTTON_DRAWING,
          }),
        ),
      },
      joins: { cap: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "press"), AutoMovieArchetypePart.ref("cap", "origin")) },
      ports: { press: AutoMovieArchetypePart.ref("mount", "press"), [faceSiteName]: AutoMovieArchetypePart.ref("cap", faceSiteName) },
      sites: { [faceSiteName]: AutoMovieArchetypePart.ref("cap", faceSiteName) },
    });
    framePorts[id] = { frame: place([b.x, y, frontZ], [0, 0, -1], [1, 0, 0]), accepts: "support" };
    uses[id] = AutoMovieArchetypePart.use(capAssembly);
    joins[id] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", id), AutoMovieArchetypePart.ref(id, "press"), [0, button.travel]);
    controls[id] = { joint: id };
    ports[faceSiteName] = AutoMovieArchetypePart.ref(id, faceSiteName);
    sites[faceSiteName] = AutoMovieArchetypePart.ref(id, faceSiteName);
  }
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, bodySites));

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ width, height, depth, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "payStation",
      units: PAY_STATION_UNITS,
      bands: sizes === "published" ? PAY_STATION_BANDS : {},
      fixed: numeric,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive("m", "The pay station cabinet has a width."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "The pay station cabinet has a height."),
        depth: AutoMovieArchetypeDraw.limitPositive("m", "The pay station cabinet has a depth."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the pay station in kilograms."),
      },
    }),
    uses,
    joins,
    controls,
    ports,
    sites,
    totalKg: mass,
  });
}
