import type { IAutoMovieCompilerModelProvider, IAutoMovieCompilerRegistry, IAutoMovieCompilerRequest } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelSlot } from "./IModelSlot";
import { bindProviders } from "./bindProviders";
import { indexProviders } from "./indexProviders";

const registry = {} as IAutoMovieCompilerRegistry;
const requestOf = (): IAutoMovieCompilerRequest => ({}) as IAutoMovieCompilerRequest;

/** A provider that writes down when it is installed and bound. */
function provider(name: string, stated: Omit<IAutoMovieCompilerModelProvider, "install">, heard: string[]): IAutoMovieCompilerModelProvider {
  return {
    ...stated,
    install: () => {
      heard.push(`install ${name}`);
      return () => {
        heard.push(`bind ${name}`);
        return { product: () => { throw new Error("Nothing is asked here."); } };
      };
    },
  };
}

describe("Providers of model products", (): void => {
  test("each is installed when one of its kinds is first asked, and bound once for a request", (): void => {
    const heard: string[] = [];
    const { kinds, archives } = indexProviders(registry, [
      provider("cloth", { products: { garment: ["cut"] } }, heard),
      provider("person", { products: { human: ["scene", "rig"], skin: ["scene"] }, archives: ["skin"] }, heard),
    ]);
    assert.deepEqual([...kinds].map(([kind, { products }]) => [kind, products]), [["garment", ["cut"]], ["human", ["scene", "rig"]], ["skin", ["scene"]]]);
    assert.deepEqual([...archives.keys()], ["skin"]);
    assert.deepEqual(heard, []);
    const [one, other]: readonly IAutoMovieCompilerRequest[] = [requestOf(), requestOf()];
    const [human, skin]: readonly (IModelSlot["view"])[] = ["human", "skin"].map((kind) => kinds.get(kind)!.view);
    const first = bindProviders(one!);
    const second = bindProviders(Object.freeze(other!));
    assert.equal(first(human!), first(skin!));
    assert.equal(first(archives.get("skin")!), first(human!));
    assert.notEqual(second(human!), first(human!));
    assert.equal(second(skin!), second(human!));
    assert.deepEqual(Reflect.ownKeys(one!), []);
    assert.deepEqual(Reflect.ownKeys(other!), []);
    assert.deepEqual(heard, ["install person", "bind person", "bind person"]);
  });

  test("two of one kind or of one archive are a mistake of whoever joins them", (): void => {
    const twice = (stated: Omit<IAutoMovieCompilerModelProvider, "install">): void => {
      indexProviders(registry, [provider("one", stated, []), provider("two", stated, [])]);
    };
    assert.throws(() => twice({ products: { garment: ["cut"] } }), /Two model providers name "garment"/);
    assert.throws(() => twice({ products: {}, archives: ["skin"] }), /Two model providers name "skin"/);
  });

  test("forwards the shared model host to provider.install on first bind", (): void => {
    let seenHost: IAutoMovieCompilerModelProvider.IHost | undefined;
    const host: IAutoMovieCompilerModelProvider.IHost = {
      assemble: () => ({ success: false, value: null, errors: [] }),
    };
    const { kinds } = indexProviders(
      registry,
      [
        {
          products: { human: ["scene"] },
          install: (_reg, received) => {
            seenHost = received;
            return () => ({
              product: () => {
                throw new Error("unused");
              },
            });
          },
        },
      ],
      host,
    );
    assert.equal(seenHost, undefined);
    kinds.get("human")!.view(requestOf());
    assert.equal(seenHost, host);
  });
});
