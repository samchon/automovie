import type { CreateSwordShapesKind } from "./CreateSwordShapesKind";
import type { ICreateSwordShapesShape } from "./ICreateSwordShapesShape";

/**
 * Each kind's shape. Every number here is an estimate not read at a source,
 * except the hands and edges, which define the kinds: guard spans and pommel
 * sizes are picture and guard collider, the hilt's mass split only moves the
 * inertia (the balance is cited), a katana's curve stands for a sori of about
 * 18 mm and a sabre's for the "pronounced curve" of the 1796 pattern.
 */
export const CREATE_SWORD_SHAPES_SHAPES: Readonly<Record<CreateSwordShapesKind, ICreateSwordShapesShape>> = {
  longsword: {
    hands: 2,
    double: true,
    reverse: false,
    curve: 0,
    guard: 0.22,
    disc: false,
    pommel: 0.025,
    hilt: [0.3, 0.2, 0.5],
  },
  armingSword: {
    hands: 1,
    double: true,
    reverse: false,
    curve: 0,
    guard: 0.18,
    disc: false,
    pommel: 0.025,
    hilt: [0.3, 0.2, 0.5],
  },
  sabre: {
    hands: 1,
    double: false,
    reverse: false,
    curve: 0.07,
    guard: 0.1,
    disc: false,
    pommel: 0.018,
    hilt: [0.4, 0.3, 0.3],
  },
  katana: {
    hands: 2,
    double: false,
    reverse: false,
    curve: 0.018,
    guard: 0.075,
    disc: true,
    pommel: 0.018,
    hilt: [0.35, 0.5, 0.15],
  },
  rapier: {
    hands: 1,
    double: true,
    reverse: false,
    curve: 0,
    guard: 0.11,
    disc: false,
    pommel: 0.022,
    hilt: [0.5, 0.15, 0.35],
  },
  dagger: {
    hands: 1,
    double: true,
    reverse: true,
    curve: 0,
    guard: 0.08,
    disc: false,
    pommel: 0.018,
    hilt: [0.35, 0.35, 0.3],
  },
  knife: {
    hands: 1,
    double: false,
    reverse: true,
    curve: 0,
    guard: 0.05,
    disc: false,
    pommel: 0.014,
    hilt: [0.25, 0.55, 0.2],
  },
};
