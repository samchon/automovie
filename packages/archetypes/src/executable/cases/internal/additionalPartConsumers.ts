import type { IAutoMoviePart } from "@automovie/interface";

import {
  AutoMovieArchetypeBundle as Bundle,
  AutoMovieArchetypeChain as Chain,
  AutoMovieArchetypeContact as Contact,
  AutoMovieArchetypeCookingPot as Pot,
  AutoMovieArchetypeFrame as Frame,
  AutoMovieArchetypeHeldTool as Tool,
  AutoMovieArchetypeHighJump as Jump,
  AutoMovieArchetypeKeyBank as Bank,
  AutoMovieArchetypeKeyField as Keys,
  AutoMovieArchetypeLeaves as Leaves,
  AutoMovieArchetypeLoadMount as Load,
  AutoMovieArchetypeMixer as Mixer,
  AutoMovieArchetypePanel as Panel,
  AutoMovieArchetypePart as A,
  AutoMovieArchetypeRotor as Rotor,
  AutoMovieArchetypeRunner as Runner,
  AutoMovieArchetypeShear as Shear,
  AutoMovieArchetypeShell as Shell,
  AutoMovieArchetypeSleeve as Sleeve,
  AutoMovieArchetypeStageCarriage as Carriage,
  AutoMovieArchetypeWheelModule as Wheel,
} from "../../../index";

/** Part builders outside the detail inventory, including templates that require a filling. */
export function additionalPartConsumers(): Readonly<Record<string, IAutoMoviePart>> {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const mount = { frame, accepts: "both" } as const;
  const base = { base: "base", body: A.frame({ socket: mount }) };
  const handle = A.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.04, depth: 0.04 },
      material: "wood", weight: { type: "measured", kg: 0.2 },
    },
    ports: { root: mount, tip: { ...mount, frame: { ...frame, xyz: [0.1, 0, 0] } } },
    sites: {
      grip: Contact.of({ frame, shape: { type: "grip", length: 0.1, radius: 0.02 } }),
      edge: Contact.of({ frame, shape: { type: "edge", length: 0.04 } }),
    },
  });
  const unit = { part: handle, demand: { mount: "root" } };
  const at = A.ref("base", "socket");
  const slot = { ...unit, at };
  const link = { ...unit, joint: { type: "hinge", range: [-45, 45] }, tip: "tip" } as const;
  const load = Load.loadBox({ length: 0.45, height: 0.35, thickness: 0.2, kg: 12 });
  const sleeve = Sleeve.create({ length: 0.415, diameter: 0.05, collarWidth: 0.03, kg: 3.5 });
  const blade = {
    bladeLength: 0.09, bladeWidth: 0.016, thickness: 0.003, shankLength: 0.06, handleOffset: 0.03,
  };
  return {
    "Bundle.part": Bundle.part({ ...base, unit, places: { first: at } }),
    "Frame.part": Frame.part({ ...base, members: { rail: slot } }),
    "Shell.part": Shell.part({ ...base, panels: { side: slot } }),
    "Runner.part": Runner.part({ ...base, gear: { foot: slot } }),
    "Leaves.part": Leaves.part({ ...base, leaves: { page: { ...slot, swing: [-15, 90] } } }),
    "KeyField.part": Keys.part({ ...base, keys: { key: { ...slot, stroke: 0.012 } } }),
    "Rotor.part": Rotor.part({
      ...base, hub: { ...slot, part: A.frame({ root: mount, outside: mount }) },
      members: { blade: { ...unit, socket: "outside" } },
    }),
    "HeldTool.part": Tool.part({
      base: "handle", handle, grips: { grip: A.ref("handle", "grip") },
      ends: { edge: A.ref("handle", "edge") },
      fittings: { guard: { ...slot, at: A.ref("handle", "tip"), joint: link.joint } },
    }),
    "Chain.arm": Chain.arm({ ...base, socket: "socket", links: { first: link, second: link } }),
    "Chain.growth": Chain.growth(base, { branch: { ...slot, joint: link.joint } }),
    "Chain.bodyPlan": Chain.bodyPlan({
      ...base, limb: link, places: { leg: { at, side: "left", phase: 0 } },
    }).part,
    "LoadMount.loadBox": load,
    "LoadMount.create": Load.create({ halfSpan: 0.28, padLength: 0.55, leftLoad: load }),
    "Panel.leaf": Panel.leaf(),
    "Panel.pivot": Panel.pivot(),
    "Panel.slide": Panel.slide(),
    "Mixer.deck": Mixer.deck(),
    "Sleeve.plate": Sleeve.plate({ outerDiameter: 0.45, boreDiameter: 0.052, thickness: 0.04, kg: 20 }),
    "Sleeve.bar": Sleeve.bar({
      between: 1.31, shaftDiameter: 0.028, grip: 0.6, hand: 0.1, shaftKg: 13,
      leftSleeve: sleeve, rightSleeve: sleeve,
    }),
    "KeyBank.key": Bank.key({ width: 0.02, height: 0.015, length: 0.1, stroke: 0.008, kg: 0.01 }),
    "KeyBank.pedal": Bank.pedal({ width: 0.04, thickness: 0.01, depth: 0.12, travel: 0.02, kg: 0.1 }),
    "CookingPot.lid": Pot.lid({ diameter: 0.2 }),
    "Shear.blade.top": Shear.blade({ ...blade, pivotSide: "top" }),
    "Shear.blade.bottom": Shear.blade({ ...blade, pivotSide: "bottom" }),
    "Shear.ringHandle": Shear.ringHandle({ ringBore: 0.022, rimWidth: 0.006 }),
    "HighJump.crossbarPart": Jump.crossbarPart(),
    "WheelModule.hub": Wheel.hub(),
    "WheelModule.tyre": Wheel.tyre(),
    "WheelModule.spokedRing": Wheel.spokedRing(),
    "WheelModule.helm": Wheel.helm(),
    "WheelModule.caster": Wheel.caster(),
    "WheelModule.pairedAxle": Wheel.pairedAxle(),
    "StageCarriage.wheel": Carriage.wheel({ radius: 0.45, boreRadius: 0.02, width: 0.06 }),
  };
}
