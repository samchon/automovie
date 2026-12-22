import type { CreateSwordShapesKind } from "./CreateSwordShapesKind";
import type { ICreateSwordShapesShape } from "./ICreateSwordShapesShape";

/**
 * Authored shape of each kind of sword.
 *
 * The hands and edges define the kinds. The hilt's shares split its mass, which
 * moves the inertia but not the balance.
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
