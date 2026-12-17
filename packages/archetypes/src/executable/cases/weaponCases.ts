import { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The promises every blade makes, whatever its kind. */
function bladePromises(curved: boolean): IArchetypePromise[] {
  return [
    {
      name: "the weapon weighs its mass dimension",
      read: { type: "mass" },
      equals: { read: { type: "dimension", id: "mass" } },
      within: 1e-9,
    },
    {
      name: "the centre of mass lies the balance above the guard",
      read: {
        type: "distance",
        from: { at: {} },
        to: { centreOfMass: true },
        along: "y",
      },
      equals: { read: { type: "dimension", id: "balance" } },
      within: 1e-6,
    },
    {
      name: "the point lies the blade length from the shoulder at the origin",
      read: {
        type: "distance",
        from: { at: {} },
        to: { site: "point" },
      },
      equals: { read: { type: "dimension", id: "bladeLength" } },
      within: 1e-6,
    },
    // A curved blade's tip leans off the chord, so only a straight blade's
    // point lies square to the line from the shoulder.
    ...(curved
      ? []
      : [
          {
            name: "the point's thrust goes along the straight blade, up",
            read: {
              type: "angle",
              from: { site: "point", axis: "x" },
              to: "y",
            },
            equals: 0,
            within: 1e-6,
          } satisfies IArchetypePromise,
        ]),
  ];
}

/** The blades held by a hilt, as virtual props. */
export const weaponCases: Readonly<Record<string, IArchetypeCase>> =
  Object.fromEntries(
    AutoMovieArchetypeSword.KINDS.map(
      (kind: AutoMovieArchetypeSword.Kind): [string, IArchetypeCase] => [
        `weapon-sword-${kind}`,
        {
          create: () => AutoMovieArchetypeSword.create({ kind }, 1),
          promises: bladePromises(kind === "sabre" || kind === "katana"),
        },
      ],
    ),
  );
