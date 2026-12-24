import type { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";

/**
 * The build of a snack vending machine, authored: the maker's brochure gives the
 * outer sizes alone.
 */
export const VENDING_MACHINE_BUILD: AutoMovieArchetypeVendingMachine.IBuild = {
  cabinetColor: "#b3202a",
  trimColor: "#2c2f33",
  glassColor: "#cfe3e8",
  displayColor: "#26332c",
  keyColor: "#c9ccd0",
  trayColor: "#8d9196",
  packetColors: ["#c8452f", "#e0a83a", "#3f7f4c", "#38659a"],
  density: 1000,
  wall: 0.03,
  door: 0.05,
  controls: 0.25,
  window: { bottom: 0.6, margin: 0.06, glass: 0.006 },
  trays: { count: 6, thickness: 0.02, chute: 0.12 },
  goods: { columns: 8, width: 0.06, height: 0.14, depth: 0.04, density: 200 },
  bin: { bottom: 0.25, height: 0.2, depth: 0.25 },
  flap: { thickness: 0.01, gap: 0.003, swing: 70 },
  keypad: {
    y: 1.2,
    columns: 3,
    rows: 4,
    pitch: 0.03,
    cap: 0.022,
    depth: 0.01,
    travel: 0.002,
  },
  display: { y: 1.45, width: 0.12, height: 0.04, recess: 0.005 },
  slots: {
    noteSlot: { y: 1.35, width: 0.08, height: 0.012 },
    cardReader: { y: 1.05, width: 0.09, height: 0.006 },
    coinSlot: { y: 0.97, width: 0.004, height: 0.03 },
  },
};
