import type {
  IAutoMovieRig,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createBarLink } from "./createBarLink";
import { createPersonRig } from "./createPersonRig";
import { TRIAL_DIGITS } from "./TRIAL_DIGITS";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import { turnBy } from "./turnBy";

/** Shares of the stature: half the palm, and the radius of a digit. */
const PALM: IAutoMovieVector3 = { x: 0.0075, y: 0.026, z: 0.024 };
const THICK: number = 0.004;

/**
 * The plain person with a flat palm and five digits of three segments in place of
 * each hand of one piece.
 *
 * A digit bends toward the palm with a positive value and straight digits lie along
 * the hand. The mass of the digits is counted in the hand. The site `Web` lies on the
 * palm between thumb and index. It and the palm have +Z toward the thumb.
 */
export function createPersonHandsRig(stature: number, mass: number): IAutoMovieRig {
  const h: number = stature;
  const plain: IAutoMovieRig = createPersonRig(h, mass);
  const on = (side: string, sign: number, below: number, before: number): Extract<IAutoMovieRigSite["on"], { type: "link" }> => ({
    type: "link", id: `${side}Hand`,
    frame: { position: { x: -sign * PALM.x * h, y: -below * h, z: before * h }, rotation: turnBy("z", 90 * sign) },
  });
  const digits: readonly { readonly links: readonly IAutoMovieRigLink[]; readonly joints: readonly IAutoMovieRigJoint[] }[] =
    TRIAL_SIDES.flatMap(({ side, sign }) => TRIAL_DIGITS.map(({ name, below, before, lean, lengths, bends }) => {
      const along: IAutoMovieVector3 = { x: 0, y: -Math.cos((lean * Math.PI) / 180), z: Math.sin((lean * Math.PI) / 180) };
      const reach = (length: number): IAutoMovieVector3 => ({ x: 0, y: along.y * length * h, z: along.z * length * h });
      return {
        links: lengths.map((length, index) => createBarLink({
          id: `${side}${name}${index + 1}`, from: TRIAL_ORIGIN.position, to: reach(length),
          radius: THICK * h, mass: 0, centre: 0.5, gyration: 0.3, material: "skin",
        })),
        joints: bends.map(([least, most], index): IAutoMovieRigJoint => ({
          id: `${side}${name}Joint${index + 1}`, parent: index === 0 ? `${side}Hand` : `${side}${name}${index}`, child: `${side}${name}${index + 1}`,
          frame: { position: index === 0 ? { x: 0, y: -below * h, z: before * h } : reach(lengths[index - 1] ?? 0), rotation: TRIAL_ORIGIN.rotation },
          motion: {
            type: "axes",
            axes: [
              ...(index === 0 ? [{ id: "spread", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 }, range: { least: -20, most: 20 }, rest: 0 }] : []),
              { id: "bend", motion: "turn" as const, direction: { x: 0, y: -sign * along.z, z: sign * along.y }, range: { least, most }, rest: 0 },
            ],
          },
        })),
      };
    }));
  const names: readonly string[] = ["Web", ...TRIAL_DIGITS.flatMap(({ name }) => [1, 2, 3].flatMap((segment) => [`${name}${segment}`, `${name}Joint${segment}`]))];
  return {
    ...plain, id: "person-hands",
    links: [
      ...plain.links.map((link): IAutoMovieRigLink => !link.id.endsWith("Hand") ? link : {
        ...link,
        solids: [{
          kind: "box", id: `${link.id}Solid`, material: "skin", halfExtents: { x: PALM.x * h, y: PALM.y * h, z: PALM.z * h },
          transform: { position: { x: 0, y: -PALM.y * h, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        }],
      }),
      ...digits.flatMap(({ links }) => links),
    ],
    joints: [...(plain.joints ?? []), ...digits.flatMap(({ joints }) => joints)],
    sites: [
      ...(plain.sites ?? []).filter(({ id }) => !id.endsWith("Palm")),
      ...TRIAL_SIDES.flatMap(({ side, sign }): readonly IAutoMovieRigSite[] => [
        {
          id: `${side}Palm`, material: "skin", on: on(side, sign, 0.03, 0),
          surface: { type: "patch", outline: [{ x: -0.02 * h, z: -0.02 * h }, { x: 0.02 * h, z: -0.02 * h }, { x: 0.02 * h, z: 0.02 * h }, { x: -0.02 * h, z: 0.02 * h }] },
        },
        { id: `${side}Web`, material: "skin", on: on(side, sign, 0.022, 0.016), surface: { type: "point" } },
      ]),
    ],
    ends: (plain.ends ?? []).map((end) => {
      const side = TRIAL_SIDES.find((one) => end.id === `${one.side}Palm`);
      if (side === undefined) return end;
      const position: IAutoMovieVector3 = { x: side.sign * (0.129 - PALM.x) * h, y: (0.08 - 0.186 - 0.146 - 0.03) * h, z: 0 };
      return { ...end, rest: { position, rotation: end.rest.rotation } };
    }),
    symmetries: (plain.symmetries ?? []).map((symmetry) => ({
      ...symmetry,
      parts: [...symmetry.parts, ...names.flatMap((name) => [{ from: `left${name}`, to: `right${name}` }, { from: `right${name}`, to: `left${name}` }])],
    })),
  };
}
