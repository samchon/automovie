import { VACUUM_CLEANER_REFERENCE } from "./VACUUM_CLEANER_REFERENCE";
import { VACUUM_CLEANER_BUILD } from "./VACUUM_CLEANER_BUILD";
import { VACUUM_CLEANER_COLORS } from "./VACUUM_CLEANER_COLORS";
import { VACUUM_CLEANER_UNITS } from "./VACUUM_CLEANER_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeVacuumCleaner } from "../../../templates/props/household/AutoMovieArchetypeVacuumCleaner";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Matter = {
  readonly material: string;
  readonly color: string;
  readonly weight:
    | { readonly type: "allocated" }
    | { readonly type: "density"; readonly kgPerM3: number };
};

/** An upright cleaner on its floor head, whose wand leans back and carries canister and loop. */
export function declareVacuumCleanerPart(
  params: AutoMovieArchetypeVacuumCleaner.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeVacuumCleaner.REFERENCE = VACUUM_CLEANER_REFERENCE;
  const buildInput: typeof AutoMovieArchetypeVacuumCleaner.BUILD = VACUUM_CLEANER_BUILD;
  const colorsInput: typeof AutoMovieArchetypeVacuumCleaner.COLORS = VACUUM_CLEANER_COLORS;
  const units: typeof AutoMovieArchetypeVacuumCleaner.UNITS = VACUUM_CLEANER_UNITS;
  const form = { ...buildInput, ...params.build };
  const colors = { ...colorsInput, ...params.colors };
  const same = Object.keys(reference).every((key) =>
    key === "mass" || key === "triggerTravel" ||
    (params as Readonly<Record<string, unknown>>)[key] === undefined,
  ) && params.build === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const get = (key: keyof typeof reference): M =>
    ((params as Readonly<Record<string, unknown>>)[key] as M | undefined) ?? reference[key];
  const headWidth = get("headWidth");
  const headDepth = get("headDepth");
  const headHeight = get("headHeight");
  const wheelDiameter = get("wheelDiameter");
  const wheelWidth = get("wheelWidth");
  const wandLength = get("wandLength");
  const wandDiameter = get("wandDiameter");
  const canisterDiameter = get("canisterDiameter");
  const canisterHeight = get("canisterHeight");
  const handleReach = get("handleReach");
  const handleDiameter = get("handleDiameter");
  const travel: M = params.triggerTravel ?? reference.triggerTravel;
  const fixed: Record<string, number> = {};
  for (const [name, value] of Object.entries({
    headWidth, headDepth, headHeight, wheelDiameter, wheelWidth,
    wandLength, wandDiameter, canisterDiameter, canisterHeight,
    handleReach, handleDiameter, triggerTravel: travel, mass: kg,
  })) {
    if (typeof value === "number") fixed[name] = value;
  }
  const half = (value: M): M => AutoMovieArchetypeMeasure.product([0.5, value]);
  const sum = (...terms: [M, M, ...M[]]): M => AutoMovieArchetypeMeasure.sum(terms);
  const diff = (from: M, away: M): M => AutoMovieArchetypeMeasure.difference(from, away);
  const neg = (value: M): M => AutoMovieArchetypeMeasure.product([-1, value]);
  const mul = (left: number, right: M): M => AutoMovieArchetypeMeasure.product([left, right]);
  const wheel = half(wheelDiameter);
  const wand = half(wandDiameter);
  const canister = half(canisterDiameter);
  const radius = half(handleDiameter);
  const side = half(headWidth);
  const inset = mul(form.bevel, headHeight);
  const neck = mul(-form.neckBack, headDepth);
  const axis = sum(headHeight, wand);
  const top = sum(axis, wandLength);
  const crown = sum(top, handleReach);
  const loop = diff(neck, half(handleReach));
  const wheelAt = sum(side, AutoMovieArchetypeMeasure.product([sum(0.5, form.wheelGap), wheelWidth]));
  const axleRadius = mul(form.axle, wheel);
  const axleHalf = sum(mul(form.axleRoot, side), half(wheelWidth));
  const knuckle = mul(form.knuckle, wandDiameter);
  const cheek = mul(form.cheek, wandDiameter);
  const cheekAt = half(sum(knuckle, cheek));
  const bevel = mul(form.wheelBevel, wheelWidth);
  const mountDepth = sum(wand, half(canister));
  const canisterFoot = sum(headHeight, AutoMovieArchetypeMeasure.product([form.canisterLift, wandDiameter]));
  const under = diff(crown, radius);
  const triggerAt = diff(neck, mul(form.triggerBack, handleReach));
  const triggerFoot = diff(under, AutoMovieArchetypeMeasure.product([sum(1, form.triggerHeight), travel]));
  const triggerCenter = sum(triggerFoot, half(mul(form.triggerHeight, travel)));
  const triggerGapRoom = mul(form.triggerGap, handleReach);
  const housingWidth = sum(mul(form.triggerWidth, handleDiameter), AutoMovieArchetypeMeasure.product([2, mul(form.housingWall, handleDiameter)]));
  const housingLength = mul(form.housingLength, handleReach);
  const housingHeight = mul(form.housingDrop, travel);
  const narrow = diff(headWidth, AutoMovieArchetypeMeasure.product([2, inset]));
  const shallow = diff(headDepth, AutoMovieArchetypeMeasure.product([2, inset]));
  const material = (name: string, color: string, density: number): Matter => ({
    material: name,
    color,
    weight: kg === undefined
      ? { type: "density", kgPerM3: density }
      : { type: "allocated" },
  });
  const body = material("plastic", colors.body, 1050);
  const dark = material("plastic", colors.dark, 1050);
  const metal = material("steel", colors.metal, 7850);
  const rubber = material("rubber", colors.dark, 1100);
  const triggerMatter = material("plastic", colors.trigger, 1050);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const localX = (worldY: M): M => neg(diff(worldY, axis));
  const localZ = (worldZ: M): M => diff(worldZ, neck);

  const wheelUnit = ((): IAutoMoviePartAssembly => {
    const framePorts: Record<string, IAutoMoviePartPort> = {
      base: { frame: identity, accepts: "both" },
      axleMount: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, neg(axleHalf), 0], []),
        accepts: "support",
      },
      leftMount: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, diff(wheelAt, half(wheelWidth)), 0], []),
        accepts: "support",
      },
      rightMount: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, neg(sum(wheelAt, half(wheelWidth))), 0], []),
        accepts: "support",
      },
    };
    const frame = AutoMovieArchetypePart.frame(framePorts);
    const axleLeaf = AutoMovieArchetypeBar.straight({
      matter: { material: "steel", color: colors.metal, weight: { type: "drawing" } },
      length: AutoMovieArchetypeMeasure.product([2, axleHalf]),
      radius: axleRadius,
    });
    const wheelLeaf = AutoMovieArchetypeTurned.solid({
      matter: rubber,
      stations: [
        { y: 0, radius: mul(form.wheelEdge, wheel), bore: mul(form.wheelBore, wheel) },
        { y: bevel, radius: wheel, bore: mul(form.wheelBore, wheel) },
        { y: diff(wheelWidth, bevel), radius: wheel, bore: mul(form.wheelBore, wheel) },
        { y: wheelWidth, radius: mul(form.wheelEdge, wheel), bore: mul(form.wheelBore, wheel) },
      ],
    });
    return AutoMovieArchetypePart.assemble({
      base: "frame",
      uses: {
        frame: AutoMovieArchetypePart.use(frame),
        axle: AutoMovieArchetypePart.use(axleLeaf),
        leftWheel: AutoMovieArchetypePart.use(wheelLeaf),
        rightWheel: AutoMovieArchetypePart.use(wheelLeaf),
      },
      joins: {
        axle: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("frame", "axleMount"),
          AutoMovieArchetypePart.ref("axle", "base"),
        ),
        left: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("frame", "leftMount"),
          AutoMovieArchetypePart.ref("leftWheel", "base"),
        ),
        right: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("frame", "rightMount"),
          AutoMovieArchetypePart.ref("rightWheel", "base"),
        ),
      },
      ports: {
        base: AutoMovieArchetypePart.ref("frame", "base"),
        leftWheel: AutoMovieArchetypePart.ref("leftWheel", "base"),
        rightWheel: AutoMovieArchetypePart.ref("rightWheel", "base"),
      },
    });
  })();

  const wandUnit = ((): IAutoMoviePartAssembly => {
    const wandLeaf = AutoMovieArchetypeBar.between({
      matter: metal,
      from: [0, 0, 0],
      to: [neg(wandLength), 0, 0],
      radius: wand,
    });
    const canisterLeaf = AutoMovieArchetypeTurned.solid({
      matter: material("plastic", colors.body, 250),
      stations: [
        { y: 0, radius: mul(form.canisterEdge, canister) },
        { y: mul(form.canisterBevel, canisterHeight), radius: canister },
        { y: AutoMovieArchetypeMeasure.product([diff(1, form.canisterBevel), canisterHeight]), radius: canister },
        { y: canisterHeight, radius: mul(form.canisterEdge, canister) },
      ],
    });
    const canisterMount = AutoMovieArchetypeLocalFrame.turns(
      [localX(canisterFoot), 0, AutoMovieArchetypeMeasure.sum([wand, canister])],
      [{ axis: "z", degrees: 90 }],
    );
    const bracket = AutoMovieArchetypePart.leaf({
      element: {
        ...dark,
        shape: {
          type: "box",
          width: mul(form.mountWidth, wandDiameter),
          height: mul(form.mountHeight, canisterHeight),
          depth: mountDepth,
        },
      },
      ports: { base: { frame: identity, accepts: "base" } },
    });
    const upright = (z: M): IAutoMoviePartLeaf => AutoMovieArchetypeBar.between({
      matter: dark,
      from: [localX(top), 0, z],
      to: [localX(crown), 0, z],
      radius,
    });
    const cross = (height: M): IAutoMoviePartLeaf => AutoMovieArchetypeBar.between({
      matter: dark,
      from: [
        localX(height),
        0,
        AutoMovieArchetypeMeasure.difference(neg(handleReach), half(handleDiameter)),
      ],
      to: [localX(height), 0, half(handleDiameter)],
      radius,
    });
    const grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [localX(crown), 0, localZ(loop)],
        [-1, 0, 0],
        [0, 0, 1],
      ),
      length: diff(handleReach, handleDiameter),
      radius,
    });
    const triggerLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...triggerMatter,
        shape: {
          type: "box",
          width: mul(form.triggerWidth, handleDiameter),
          height: mul(form.triggerHeight, travel),
          depth: mul(form.triggerLength, handleReach),
        },
      },
      ports: { base: { frame: identity, accepts: "both" } },
      sites: {
        powerTriggerPush: {
          ...AutoMovieArchetypeContact.pad({
            frame: AutoMovieArchetypeLocalFrame.facing(
              [0, neg(half(mul(form.triggerHeight, travel))), 0],
              [0, -1, 0],
              [0, 0, 1],
            ),
            width: mul(form.triggerLength, handleReach),
            depth: mul(form.triggerWidth, handleDiameter),
          }),
          height: triggerGapRoom,
        },
      },
    });
    const triggerHousingLeaf = AutoMovieArchetypePart.leaf({
      element: {
        material: "plastic",
        color: colors.dark,
        weight: { type: "drawing" },
        shape: {
          type: "box",
          width: housingWidth,
          height: housingHeight,
          depth: housingLength,
        },
      },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    const frame = AutoMovieArchetypePart.frame(
      {
        base: { frame: identity, accepts: "both" },
        wandMount: { frame: identity, accepts: "support" },
        canisterMount: { frame: canisterMount, accepts: "support" },
        bracketMount: {
          frame: AutoMovieArchetypeLocalFrame.turns(
            [localX(sum(canisterFoot, half(canisterHeight))), 0, half(mountDepth)],
            [{ axis: "z", degrees: 90 }],
          ),
          accepts: "support",
        },
        uprightFrontMount: { frame: identity, accepts: "support" },
        uprightBackMount: { frame: identity, accepts: "support" },
        crossTopMount: { frame: identity, accepts: "support" },
        crossCrownMount: { frame: identity, accepts: "support" },
        knuckleMount: {
          frame: AutoMovieArchetypeLocalFrame.turns([0, neg(half(knuckle)), 0], []),
          accepts: "support",
        },
        triggerMount: {
          frame: AutoMovieArchetypeLocalFrame.turns(
            [localX(triggerCenter), 0, localZ(triggerAt)],
            [{ axis: "z", degrees: 90 }],
          ),
          accepts: "support",
        },
        triggerHousingMount: {
          frame: AutoMovieArchetypeLocalFrame.turns(
            [localX(diff(under, half(housingHeight))), 0, localZ(triggerAt)],
            [{ axis: "z", degrees: 90 }],
          ),
          accepts: "support",
        },
      },
      { grip },
    );
    const knuckleLeaf = AutoMovieArchetypeTurned.solid({
      matter: dark,
      stations: [
        { y: 0, radius: wand },
        { y: knuckle, radius: wand },
      ],
    });
    const uses = {
      frame: AutoMovieArchetypePart.use(frame),
      wand: AutoMovieArchetypePart.use(wandLeaf),
      canister: AutoMovieArchetypePart.use(canisterLeaf),
      canisterMount: AutoMovieArchetypePart.use(bracket),
      knuckle: AutoMovieArchetypePart.use(knuckleLeaf),
      uprightFront: AutoMovieArchetypePart.use(upright(0)),
      uprightBack: AutoMovieArchetypePart.use(upright(neg(handleReach))),
      crossTop: AutoMovieArchetypePart.use(cross(top)),
      crossCrown: AutoMovieArchetypePart.use(cross(crown)),
      trigger: AutoMovieArchetypePart.use(triggerLeaf),
      triggerHousing: AutoMovieArchetypePart.use(triggerHousingLeaf),
    };
    const fixedRef = (mount: string, use: string) =>
      AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("frame", mount),
        AutoMovieArchetypePart.ref(use, "base"),
      );
    return AutoMovieArchetypePart.assemble({
      base: "frame",
      uses,
      joins: {
        wand: fixedRef("wandMount", "wand"),
        canister: fixedRef("canisterMount", "canister"),
        canisterMount: fixedRef("bracketMount", "canisterMount"),
        knuckle: fixedRef("knuckleMount", "knuckle"),
        uprightFront: fixedRef("uprightFrontMount", "uprightFront"),
        uprightBack: fixedRef("uprightBackMount", "uprightBack"),
        crossTop: fixedRef("crossTopMount", "crossTop"),
        crossCrown: fixedRef("crossCrownMount", "crossCrown"),
        triggerHousing: fixedRef("triggerHousingMount", "triggerHousing"),
        trigger: AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("frame", "triggerMount"),
          AutoMovieArchetypePart.ref("trigger", "base"),
          [0, travel],
        ),
      },
      ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
      sites: {
        grip: AutoMovieArchetypePart.ref("frame", "grip"),
        powerTriggerPush: AutoMovieArchetypePart.ref("trigger", "powerTriggerPush"),
      },
      controls: { powerTrigger: { joint: "trigger" } },
    });
  })();

  const headCorner = mul(form.corner, headHeight);
  const headRoofDepth = mul(form.roofFront, headDepth);
  const headRect = (hx: M, hzBack: M, hzFront: M): AutoMovieArchetypeSketch.ISection["outline"] => [
    { point: [neg(hx), neg(hzBack)], corner: true },
    { point: [hx, neg(hzBack)], corner: true },
    { point: [hx, hzFront], corner: true },
    { point: [neg(hx), hzFront], corner: true },
  ];
  const floorHead = AutoMovieArchetypePart.leaf({
    element: {
      ...body,
      shape: { type: "box", width: headWidth, height: headHeight, depth: headDepth },
    },
    ports: { base: { frame: identity, accepts: "both" } },
    drawing: AutoMovieArchetypeSketch.loft<string>([
      AutoMovieArchetypeSketch.section<string>(neg(half(headHeight)), headRect(side, half(headDepth), half(headDepth))),
      AutoMovieArchetypeSketch.section<string>(
        half(headHeight),
        headRect(diff(side, headCorner), diff(half(headDepth), headCorner), diff(half(headRoofDepth), headCorner)),
      ),
    ]),
  });
  const neckCheek = AutoMovieArchetypePart.leaf({
    element: {
      ...body,
      shape: { type: "box", width: cheek, height: wandDiameter, depth: wandDiameter },
    },
    ports: { base: { frame: identity, accepts: "base" } },
  });
  const root = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      headMount: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, half(headHeight), 0], []),
        accepts: "support",
      },
      wheelMount: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, wheel, neck], [{ axis: "z", degrees: -90 }]),
        accepts: "support",
      },
      neckMount: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, axis, neck], [{ axis: "z", degrees: -90 }]),
        accepts: "support",
      },
      leftCheek: {
        frame: AutoMovieArchetypeLocalFrame.turns([cheekAt, axis, neck], []),
        accepts: "support",
      },
      rightCheek: {
        frame: AutoMovieArchetypeLocalFrame.turns([neg(cheekAt), axis, neck], []),
        accepts: "support",
      },
    },
    {
      floorHead: AutoMovieArchetypeContact.rest({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
        width: narrow,
        depth: shallow,
      }),
    },
  );
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      floorHead: AutoMovieArchetypePart.use(floorHead),
      neckLeft: AutoMovieArchetypePart.use(neckCheek),
      neckRight: AutoMovieArchetypePart.use(neckCheek),
      wheels: AutoMovieArchetypePart.use(wheelUnit),
      wand: AutoMovieArchetypePart.use(wandUnit),
    },
    joins: {
      floorHead: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "headMount"),
        AutoMovieArchetypePart.ref("floorHead", "base"),
      ),
      neckLeft: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "leftCheek"),
        AutoMovieArchetypePart.ref("neckLeft", "base"),
      ),
      neckRight: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "rightCheek"),
        AutoMovieArchetypePart.ref("neckRight", "base"),
      ),
      wheelSpin: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", "wheelMount"),
        AutoMovieArchetypePart.ref("wheels", "base"),
        "endless",
      ),
      neckHinge: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", "neckMount"),
        AutoMovieArchetypePart.ref("wand", "base"),
        [0, form.lean],
      ),
    },
    controls: {
      neckHinge: { joint: "neckHinge" },
      powerTrigger: AutoMovieArchetypePart.ref("wand", "powerTrigger"),
      wheelSpin: { joint: "wheelSpin" },
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      floorHead: AutoMovieArchetypePart.ref("root", "floorHead"),
      grip: AutoMovieArchetypePart.ref("wand", "grip"),
      powerTriggerPush: AutoMovieArchetypePart.ref("wand", "powerTriggerPush"),
    },
    bands: {
      leftWheel: AutoMovieArchetypeBandRoll.of({
        at: AutoMovieArchetypePart.ref("wheels", "leftWheel"),
        axis: { joint: "wheelSpin" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: wheel,
        interval: [0, wheelWidth],
        material: "rubber",
      }),
      rightWheel: AutoMovieArchetypeBandRoll.of({
        at: AutoMovieArchetypePart.ref("wheels", "rightWheel"),
        axis: { joint: "wheelSpin" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: wheel,
        interval: [0, wheelWidth],
        material: "rubber",
      }),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "vacuumCleaner", units, fixed },
  });
}
