import type { IAutoMoviePart } from "@automovie/interface";

import {
  AutoMovieArchetypeChain,
  AutoMovieArchetypeContact,
  AutoMovieArchetypeCourse,
  AutoMovieArchetypeCookingPot,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeHeldTool,
  AutoMovieArchetypeHighJump,
  AutoMovieArchetypeKeyField,
  AutoMovieArchetypeLeaves,
  AutoMovieArchetypeLoadMount,
  AutoMovieArchetypeMixer,
  AutoMovieArchetypePanel,
  AutoMovieArchetypePart,
  AutoMovieArchetypeRotor,
  AutoMovieArchetypeRunner,
  AutoMovieArchetypeShear,
  AutoMovieArchetypeShell,
  AutoMovieArchetypeSleeve,
  AutoMovieArchetypeStageCarriage,
  AutoMovieArchetypeWheelModule,
} from "../../../index";

/** Part builders outside the detail inventory, including templates that require a filling. */
export function additionalPartConsumers(): Readonly<Record<string, IAutoMoviePart>> {
  const frame = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const mount = { frame, accepts: "both" } as const;
  const base = { base: "base", body: AutoMovieArchetypePart.frame({ socket: mount }) };
  const handle = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.04, depth: 0.04 },
      material: "wood", weight: { type: "measured", kg: 0.2 },
    },
    ports: { root: mount, tip: { ...mount, frame: { ...frame, xyz: [0.1, 0, 0] } } },
    sites: {
      grip: AutoMovieArchetypeContact.of({ frame, shape: { type: "grip", length: 0.1, radius: 0.02 } }),
      edge: AutoMovieArchetypeContact.of({ frame, shape: { type: "edge", length: 0.04 } }),
    },
  });
  const unit = { part: handle, demand: { mount: "root" } };
  const at = AutoMovieArchetypePart.ref("base", "socket");
  const slot = { ...unit, at };
  const link = { ...unit, joint: { type: "hinge", range: [-45, 45] }, tip: "tip" } as const;
  const load = AutoMovieArchetypeLoadMount.loadBox({ length: 0.45, height: 0.35, thickness: 0.2, kg: 12 });
  const sleeve = AutoMovieArchetypeSleeve.part({ length: 0.415, diameter: 0.05, collarWidth: 0.03, kg: 3.5 });
  const blade = {
    bladeLength: 0.09, bladeWidth: 0.016, thickness: 0.003, shankLength: 0.06, handleOffset: 0.03,
  };
  return {
    "Frame.part": AutoMovieArchetypeFrame.part({ ...base, members: { rail: slot } }),
    "Course.part": AutoMovieArchetypeCourse.part({
      member: handle,
      course: { shape: { type: "line", along: "x", align: "min", length: 0.2 }, count: 2 },
    }),
    "Shell.part": AutoMovieArchetypeShell.part({ ...base, panels: { side: slot } }),
    "Runner.part": AutoMovieArchetypeRunner.part({ ...base, gear: { foot: slot } }),
    "Leaves.part": AutoMovieArchetypeLeaves.part({ ...base, leaves: { page: { ...slot, swing: [-15, 90] } } }),
    "KeyField.part": AutoMovieArchetypeKeyField.part({ ...base, keys: { key: { ...slot, stroke: 0.012 } } }),
    "Rotor.part": AutoMovieArchetypeRotor.part({
      ...base, hub: { ...slot, part: AutoMovieArchetypePart.frame({ root: mount, outside: mount }) },
      members: { blade: { ...unit, socket: "outside" } },
    }),
    "HeldTool.part": AutoMovieArchetypeHeldTool.part({
      base: "handle", handle, grips: { grip: AutoMovieArchetypePart.ref("handle", "grip") },
      ends: { edge: AutoMovieArchetypePart.ref("handle", "edge") },
      fittings: { guard: { ...slot, at: AutoMovieArchetypePart.ref("handle", "tip"), joint: link.joint } },
    }),
    "Chain.arm": AutoMovieArchetypeChain.arm({ ...base, socket: "socket", links: { first: link, second: link } }),
    "Chain.growth": AutoMovieArchetypeChain.growth(base, { branch: { ...slot, joint: link.joint } }),
    "Chain.bodyPlan": AutoMovieArchetypeChain.bodyPlan({
      ...base, limb: link, places: { leg: { at, side: "left" } },
    }).part,
    "LoadMount.loadBox": load,
    "LoadMount.part": AutoMovieArchetypeLoadMount.part({ halfSpan: 0.28, padLength: 0.55, leftLoad: load }),
    "Panel.leaf": AutoMovieArchetypePanel.leaf(),
    "Panel.pivot": AutoMovieArchetypePanel.pivot(),
    "Panel.slide": AutoMovieArchetypePanel.slide(),
    "Mixer.deck": AutoMovieArchetypeMixer.deck(),
    "Sleeve.plate": AutoMovieArchetypeSleeve.plate({ outerDiameter: 0.45, boreDiameter: 0.052, thickness: 0.04, kg: 20 }),
    "Sleeve.bar": AutoMovieArchetypeSleeve.bar({
      between: 1.31, shaftDiameter: 0.028, grip: 0.6, hand: 0.1, shaftKg: 13,
      leftSleeve: sleeve, rightSleeve: sleeve,
    }),
    "CookingPot.lid": AutoMovieArchetypeCookingPot.lid({ diameter: 0.2 }),
    "Shear.blade.top": AutoMovieArchetypeShear.blade({ ...blade, pivotSide: "top" }),
    "Shear.blade.bottom": AutoMovieArchetypeShear.blade({ ...blade, pivotSide: "bottom" }),
    "Shear.ringHandle": AutoMovieArchetypeShear.ringHandle({ ringBore: 0.022, rimWidth: 0.006 }),
    "HighJump.crossbarPart": AutoMovieArchetypeHighJump.crossbarPart(),
    "WheelModule.hub": AutoMovieArchetypeWheelModule.hub(),
    "WheelModule.tyre": AutoMovieArchetypeWheelModule.tyre(),
    "WheelModule.spokedRing": AutoMovieArchetypeWheelModule.spokedRing(),
    "WheelModule.helm": AutoMovieArchetypeWheelModule.helm(),
    "WheelModule.caster": AutoMovieArchetypeWheelModule.caster(),
    "WheelModule.pairedAxle": AutoMovieArchetypeWheelModule.pairedAxle(),
    "StageCarriage.wheel": AutoMovieArchetypeStageCarriage.wheel({ radius: 0.45, boreRadius: 0.02, width: 0.06, kg: 40 }),
  };
}
