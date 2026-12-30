import type {
  IAutoMoviePartAttachment,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieStagingBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { AutoMovieMotionControl } from "../../../primitives/pose/AutoMovieMotionControl";
import type { IStagedCase } from "./IStagedCase";
import { promised } from "./promised";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/**
 * Exposed part controls and timed port-to-port attachment intervals.
 *
 * A rotary hub turns an attached wheel across `[spin/begin, spin/end)` and releases it cleanly at
 * `spin/end`, while a dual-control panel sequences two rotary controls over named turn moments.
 */
export function controlCases(): readonly IStagedCase[] {
  return [rotaryAttachment(), sequencedPanel()];
}

function rotaryAttachment(): IStagedCase {
  return {
    name: "control-rotary-attach",
    stage: () => {
      const spin = AutoMovieMotionControl.turn({
        id: "spin",
        ramp: 0.1, rampShare: 0.25, // Release from rest with the hub 720 / 7200 s ramp.
        location: here(),
        body: "hub",
        control: "spin",
        from: 0,
        to: 90,
        start: 0,
        duration: 1,
      });
      const attached: IAutoMoviePartAttachment = AutoMovieMotionControl.attach({
        location: here(),
        support: { body: "hub", port: "mount" },
        base: { body: "wheel", port: "seat" },
        from: at("spin/begin"),
        to: at("spin/end"),
      });
      return {
        seconds: 1.5,
        bodies: hubAndWheel(),
        statements: [
          spin,
          {
            type: "relation",
            id: "wheelOnHub",
            location: here(),
            during: attached.during,
            a: onPart(attached.support.body, attached.support.port),
            b: onPart(attached.base.body, attached.base.port),
            meet: "frames",
            lead: 1,
          },
          promised("wheelTracked", here(), at("spin/end"), { type: "coordinate", coordinate: { body: "hub", of: "spin" } }, { least: 88, most: 92 }),
        ],
      };
    },
  };
}

function sequencedPanel(): IStagedCase {
  return {
    name: "control-panel-sequence",
    stage: () => ({
      seconds: 2,
      bodies: [dualControlPanel("panel")],
      statements: [
        AutoMovieMotionControl.turn({
          id: "forward",
          ramp: 0.1, rampShare: 0.25, // Panel speed divided by acceleration, 720 / 7200.
          location: here(),
          body: "panel",
          control: "lhs",
          from: 0,
          to: 90,
          start: 0,
          duration: 1,
        }),
        AutoMovieMotionControl.turn({
          id: "back",
          ramp: 0.1, rampShare: 0.25,
          location: here(),
          body: "panel",
          control: "lhs",
          from: 90,
          to: 0,
          start: at("forward/end"),
          duration: 1,
        }),
        promised("lhsReturned", here(), at("back/end"), { type: "coordinate", coordinate: { body: "panel", of: "lhs" } }, { least: -2, most: 2 }),
      ],
    }),
  };
}

function dualControlPanel(id: string): IAutoMovieStagingBody {
  const axis = (name: string): IAutoMovieRigAxis => ({
    id: name,
    motion: "turn",
    direction: { x: 0, y: 1, z: 0 },
    range: { least: -120, most: 120 },
    rest: 0,
    speed: 720,
    acceleration: 7200,
  });
  const dialLink = (name: string): IAutoMovieRigLink => ({
    id: name,
    mass: { mass: 0.2, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN },
    solids: [{
      kind: "box",
      id: `${name}Solid`,
      material: "steel",
      halfExtents: { x: 0.06, y: 0.005, z: 0.01 },
      transform: { position: ORIGIN, rotation: IDENTITY },
    }],
  });
  const hinge = (name: string, child: string, position: IAutoMovieVector3): IAutoMovieRigJoint => ({
    id: name,
    parent: "panel",
    child,
    frame: { position, rotation: IDENTITY },
    motion: { type: "axes", axes: [axis("turn")] },
  });
  return {
    id,
    fixed: true,
    start: {
      in: { type: "world" },
      place: { position: ORIGIN, rotation: IDENTITY },
      values: [{ of: "lhs", value: 0 }, { of: "rhs", value: 0 }],
    },
    rig: {
      type: "rig",
      id,
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "panel",
          mass: null,
          solids: [{
            kind: "box",
            id: "panelSolid",
            material: "steel",
            halfExtents: { x: 0.3, y: 0.01, z: 0.12 },
            transform: { position: ORIGIN, rotation: IDENTITY },
          }],
        },
        dialLink("leftDial"),
        dialLink("rightDial"),
      ],
      joints: [
        hinge("lhs", "leftDial", { x: -0.15, y: 0.02, z: 0 }),
        hinge("rhs", "rightDial", { x: 0.15, y: 0.02, z: 0 }),
      ],
      sites: [],
    },
  };
}

function hubAndWheel(): readonly [IAutoMovieStagingBody, IAutoMovieStagingBody] {
  const hub: IAutoMovieStagingBody = {
    id: "hub",
    fixed: true,
    start: {
      in: { type: "world" },
      place: { position: { x: 0, y: 0.5, z: 0 }, rotation: IDENTITY },
      values: [{ of: "spin", value: 0 }],
    },
    rig: {
      type: "rig",
      id: "hub",
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        { id: "base", mass: null, solids: [{ kind: "box", id: "baseSolid", material: "steel", halfExtents: { x: 0.04, y: 0.01, z: 0.04 }, transform: { position: ORIGIN, rotation: IDENTITY } }] },
        { id: "flange", mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.002, y: 0.002, z: 0.002 }, products: ORIGIN }, solids: [{ kind: "box", id: "flangeSolid", material: "steel", halfExtents: { x: 0.05, y: 0.01, z: 0.05 }, transform: { position: ORIGIN, rotation: IDENTITY } }] },
      ],
      joints: [{
        id: "spin",
        parent: "base",
        child: "flange",
        frame: { position: { x: 0, y: 0.04, z: 0 }, rotation: IDENTITY },
        motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -360, most: 360 }, rest: 0, speed: 720, acceleration: 7200 }] },
      }],
      sites: [{ id: "mount", material: "steel", surface: { type: "point" }, on: { type: "link", id: "flange", frame: { position: { x: 0.05, y: 0, z: 0 }, rotation: IDENTITY } } }],
    },
  };
  const wheelBase = placeBox({ id: "wheel", half: { x: 0.08, y: 0.02, z: 0.08 }, mass: 2, at: { x: 0.13, y: 0.54, z: 0 } });
  if (wheelBase.rig.type !== "rig") throw new Error("expected rig body for wheel");
  const wheel: IAutoMovieStagingBody = {
    ...wheelBase,
    rig: {
      ...wheelBase.rig,
      sites: [
        ...(wheelBase.rig.sites ?? []),
        { id: "seat", material: "wood", surface: { type: "point" }, on: { type: "link", id: "box", frame: { position: { x: -0.08, y: 0, z: 0 }, rotation: IDENTITY } } },
      ],
    },
  };
  return [hub, wheel];
}
