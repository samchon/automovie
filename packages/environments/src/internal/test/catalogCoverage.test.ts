import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieSpaceLayer } from "@automovie/interface";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { types } from "node:util";
import { afterAll, describe, test } from "vitest";

import * as environments from "../../index";

type Published = typeof environments;

type OptionalKeys<P> = {
  [K in keyof P]-?: object extends Pick<P, K> ? K : never;
}[keyof P];

/** What the catalog states of one public function. */
interface IEntry<P> {
  /** A sound request from which each choice departs. */
  readonly base: P;

  /** Another value of every optional input, each of which changes the place. */
  readonly choices: { readonly [K in OptionalKeys<P>]: NonNullable<P[K]> };

  /** Files of other workspace members that call it, from the repository root. */
  readonly uses: readonly string[];

  /** Declare the request and compile the smallest place that holds it. */
  readonly stand: (props: P) => IAutoMovieSpaceLayer;
}

/** The type checker asks for every export, function and optional input. */
type Catalog = {
  readonly [N in keyof Published]: {
    readonly [F in keyof Published[N]]: Published[N][F] extends (
      props: infer P,
    ) => unknown
      ? IEntry<P>
      : never;
  };
};

const compiler: AutoMovieCompiler = new AutoMovieCompiler({
  capacity: 64 * 1024 * 1024,
  brands: types,
});
afterAll(() => compiler.close());

const CATALOG: Catalog = {
  AutoMovieEnvironmentOpening: {
    betweenRooms: {
      // The two rooms share a wall along z and one along x.
      base: {
        id: "way",
        kind: "passage",
        from: "loft",
        to: "store",
        edge: { from: { x: 4, z: 2 }, to: { x: 4, z: 5 } },
        width: 1,
        height: 2,
      },
      choices: {
        edge: { from: { x: 4, z: 2 }, to: { x: 6, z: 2 } },
        along: { align: "start" },
        sill: 0.5,
        outline: [
          { x: -0.5, y: 0 },
          { x: 0.5, y: 0 },
          { x: 0, y: 1.5 },
        ],
      },
      uses: [],
      stand: standOpening,
    },
  },
};

/** An L-shaped room, a smaller one in its notch and one opening of their storey. */
function standOpening(
  props: environments.AutoMovieEnvironmentOpening.IBetweenRooms,
): IAutoMovieSpaceLayer {
  const compiled = compiler.environment.compile({
    type: "environment",
    id: "town",
    entries: [
      {
        id: "house",
        type: "place",
        content: {
          type: "building",
          levels: [
            {
              id: "ground",
              height: 2.75,
              rooms: [
                {
                  id: "loft",
                  outline: {
                    type: "polygon",
                    vertices: [
                      { x: 0, z: 0 },
                      { x: 6, z: 0 },
                      { x: 6, z: 2 },
                      { x: 4, z: 2 },
                      { x: 4, z: 5 },
                      { x: 0, z: 5 },
                    ],
                  },
                },
                {
                  id: "store",
                  outline: { type: "rectangle", x: 4, z: 2, width: 2, depth: 3 },
                },
              ],
              openings: [
                environments.AutoMovieEnvironmentOpening.betweenRooms(props),
              ],
            },
          ],
          wallThickness: 0.25,
          slabThickness: 0.25,
          finish: { color: "#c1b7a5", metallic: 0, roughness: 0.5 },
        },
      },
    ],
  });
  assert.ok(
    compiled.success,
    JSON.stringify(!compiled.success && compiled.errors),
  );
  const layers = compiler.environment.spaceLayers(compiled.value);
  assert.ok(layers.success);
  return layers.value[0]!;
}

/** Names of the functions that the package publishes, as `Namespace.function`. */
function published(root: object): string[] {
  return Object.entries(root)
    .flatMap(([owner, members]) =>
      Object.entries(members as object)
        .filter(([, value]) => typeof value === "function")
        .map(([name]) => `${owner}.${name}`),
    )
    .sort();
}

/** Files that call each function by its published name. */
function callers(
  names: readonly string[],
  files: ReadonlyMap<string, string>,
): Record<string, string[]> {
  return Object.fromEntries(
    names.map((name) => [
      name,
      [...files]
        .filter(([, text]) =>
          new RegExp(`\\b${name.replace(".", "\\.")}\\b`, "u").test(text),
        )
        .map(([file]) => file)
        .sort(),
    ]),
  );
}

/** Sources of every workspace member whose manifest names this package. */
function dependents(): Map<string, string> {
  const root: string = join(__dirname, "../../../../..");
  const members: string[] = [
    ...readdirSync(join(root, "packages")).map((name) => `packages/${name}`),
    "packages/cli/scaffold/production",
    "test",
    "website",
  ].filter((member) => {
    const manifest: string = join(root, member, "package.json");
    if (member === "packages/environments" || !existsSync(manifest))
      return false;
    const fields = JSON.parse(readFileSync(manifest, "utf8"));
    return [fields.dependencies, fields.devDependencies].some(
      (field) => field?.["@automovie/environments"] !== undefined,
    );
  });
  return new Map(
    members.flatMap((member) =>
      readdirSync(join(root, member, "src"), {
        recursive: true,
        encoding: "utf8",
      })
        .filter((file) => /\.[cm]?tsx?$/u.test(file))
        .map((file): [string, string] => [
          `${member}/src/${file.replaceAll("\\", "/")}`,
          readFileSync(join(root, member, "src", file), "utf8"),
        ]),
    ),
  );
}

describe("environment catalog", (): void => {
  const entries = Object.entries(CATALOG).flatMap(([owner, members]) =>
    Object.entries(members).map(
      ([name, entry]) => [`${owner}.${name}`, entry] as const,
    ),
  );
  const names: string[] = entries.map(([name]) => name).sort();

  test("records every published function and the files that call it", (): void => {
    assert.deepEqual(names, published(environments));
    assert.deepEqual(
      published({ ...environments, Added: { make: (): void => {} } }),
      ["Added.make", ...names].sort(),
    );

    assert.deepEqual(
      callers(names, dependents()),
      Object.fromEntries(entries.map(([name, { uses }]) => [name, [...uses]])),
    );
    const planted: ReadonlyMap<string, string> = new Map([
      ["other.ts", "AutoMovieEnvironmentOpening.betweenRoomsLater({});"],
      ["reader.ts", "AutoMovieEnvironmentOpening.betweenRooms({});"],
    ]);
    assert.deepEqual(callers(names, planted), {
      "AutoMovieEnvironmentOpening.betweenRooms": ["reader.ts"],
    });
  });

  test.each(entries)(
    "changes the place by every optional input of %s",
    (_name, { base, choices, stand }): void => {
      const plain: IAutoMovieSpaceLayer = stand(base);
      assert.deepEqual(stand({ ...base }), plain);
      for (const [key, value] of Object.entries(choices))
        assert.notDeepEqual(stand({ ...base, [key]: value }), plain, key);
    },
  );
});
