import { AutoMovieArchetypeDeskMonitor } from "../../templates/props/AutoMovieArchetypeDeskMonitor";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { travelEndState } from "./internal/travelEndState";

const { single: S, dualStand: D } = AutoMovieArchetypeDeskMonitor.REFERENCE;

type Changes = Partial<Record<AutoMovieArchetypeDeskMonitor.Dimension, number>>;

const monitor = (kind: AutoMovieArchetypeDeskMonitor.Kind, changes: Changes = {}) =>
  AutoMovieArchetypeDeskMonitor.part({
    kind,
    ...AutoMovieArchetypeDeskMonitor.REFERENCE[kind],
    ...changes,
    kg: changes.mass ?? AutoMovieArchetypeDeskMonitor.REFERENCE[kind].mass,
  });

const fault = (changes: Changes, reason: string): IArchetypeCase => ({
  create: () => monitor("single", changes),
  faults: reason,
});

/** Height of the panel's lower edge at rest. */
const EDGE = S.baseThickness + S.standHeight - S.panelHeight / 2;

const columnInSleeve = (length: number): IArchetypePromise => ({
  name: `${length} m of the column stay in the sleeve`,
  read: {
    type: "distance",
    from: { parts: ["column"], align: { y: "min" } },
    to: { parts: ["sleeve"], align: { y: "max" } },
    along: "y",
  },
  equals: length,
  within: 1e-9,
});

/** What an eye, a hand and a desk need of the monitor. */
export const deskMonitorCases: Readonly<Record<string, IArchetypeCase>> = {
  "deskMonitor-single": {
    create: () => monitor("single"),
    promises: [
      RESTING_PROMISE,
      facingPromise("face", "z", 0),
      facingPromise("baseSupport", "y", 180),
      facingPromise("powerButton", "y", 180),
      partReaches("panel", "y", "min", EDGE),
      columnInSleeve(S.sleeveHeight),
      {
        name: "the tilt head holds the panel by its back",
        read: {
          type: "distance",
          from: { parts: ["tiltHead"], align: { z: "max" } },
          to: { parts: ["panel"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "deskMonitor-dual": {
    create: () => monitor("dualStand"),
    promises: [
      RESTING_PROMISE,
      facingPromise("secondFace", "z", 0),
      facingPromise("secondBezelGrip", "y", 0),
      {
        name: "the two panels stand the stated gap apart",
        read: { type: "gap", from: ["panel"], to: ["secondPanel"] },
        equals: D.screenGap,
        within: 1e-6,
      },
    ],
  },
  "deskMonitor-three-panels": {
    create: () => AutoMovieArchetypeDeskMonitor.part({ kind: "dualStand", panels: 3, ...D, kg: D.mass }),
    promises: [
      RESTING_PROMISE,
      facingPromise("face3", "z", 0),
      ...placedAt("secondFace", { x: 0 }),
      {
        name: "the second and the third panel stand the stated gap apart",
        read: { type: "gap", from: ["secondPanel"], to: ["panel3"] },
        equals: D.screenGap,
        within: 1e-6,
      },
    ],
  },
  "deskMonitor-raised": {
    create: () => monitor("single"),
    state: travelEndState("height"),
    promises: [
      partReaches("panel", "y", "min", EDGE + S.columnTravel),
      columnInSleeve(S.sleeveHeight - S.columnTravel),
    ],
  },
  "deskMonitor-tipped-forward": {
    create: () => monitor("single"),
    state: travelEndState("tilt"),
    promises: [
      facingPromise("face", "y", 90 + S.tiltForward),
      {
        name: "the panel tipped forward clears the sleeve",
        read: { type: "gap", from: ["panel"], to: ["sleeve"] },
        least: 0.005,
      },
      {
        name: "the panel tipped forward and its button clear the base",
        read: { type: "gap", from: ["panel", "powerCap"], to: ["base"] },
        least: 0.05,
      },
      {
        name: "the tipped head clears the sleeve",
        read: { type: "gap", from: ["tiltHead"], to: ["sleeve"] },
        least: 0.005,
      },
    ],
  },
  "deskMonitor-tipped-back": {
    create: () => monitor("single"),
    state: travelEndState("tilt", "reverse"),
    promises: [facingPromise("face", "y", 90 - S.tiltBack)],
  },
  "deskMonitor-power-pressed": {
    create: () => monitor("single"),
    state: travelEndState("powerButton"),
    promises: placedAt("powerButton", {
      y: EDGE - S.buttonDiameter / 2 + S.buttonTravel,
    }),
  },
  "deskMonitor-second-power-pressed": {
    create: () => monitor("dualStand"),
    state: travelEndState("secondPowerButton"),
    promises: placedAt("secondPowerButton", {
      y: EDGE - D.buttonDiameter / 2 + D.buttonTravel,
    }),
  },
  "deskMonitor-large": {
    create: () =>
      AutoMovieArchetypeDeskMonitor.part({
        kind: "single",
        panelWidth: 0.7,
        panelHeight: 0.4,
        panelThickness: 0.03,
        bezel: 0.01,
        standHeight: 0.36,
        sleeveHeight: 0.2,
        columnTravel: 0.12,
        columnWidth: 0.06,
        baseWidth: 0.3,
        baseDepth: 0.24,
        baseThickness: 0.015,
        tiltBack: 15,
        tiltForward: 5,
        buttonDiameter: 0.014,
        buttonTravel: 0.001,
        kg: 7,
        build: { head: { width: 2, height: 1 } },
      }),
    promises: [
      RESTING_PROMISE,
      columnInSleeve(0.2),
      partReaches("panel", "y", "min", 0.175),
      partReaches("tiltHead", "x", "max", 0.06),
      facingPromise("powerInlet", "z", 180),
    ],
  },
  "deskMonitor-tipped-into-its-base": {
    create: () => monitor("single", { panelHeight: 0.54, baseDepth: 0.4, tiltForward: 40 }),
    faults: true,
  },
  "deskMonitor-gap-on-single": fault({ screenGap: 0.02 }, OTHER_KIND_REASON),
  "deskMonitor-bezel-over-width": fault(
    { panelWidth: 0.015 },
    "The bezel leaves a screen across the panel.",
  ),
  "deskMonitor-bezel-over-height": fault(
    { panelHeight: 0.015 },
    "The bezel leaves a screen down the panel.",
  ),
  "deskMonitor-panel-on-base": {
    create: () => monitor("single", { panelHeight: 0.6 }),
    faults: true,
  },
  "deskMonitor-column-out-of-sleeve": fault(
    { columnTravel: 0.17 },
    "The raised column stays in its sleeve.",
  ),
  "deskMonitor-head-in-sleeve": fault(
    { sleeveHeight: 0.27 },
    "The tilt head stands above the sleeve.",
  ),
  "deskMonitor-button-wider-than-edge": fault(
    { buttonDiameter: 0.03 },
    "The power button fits the panel's edge.",
  ),
  "deskMonitor-sunk-button": fault(
    { buttonTravel: 0.01 },
    "The pressed power button stays proud of the panel.",
  ),
};
