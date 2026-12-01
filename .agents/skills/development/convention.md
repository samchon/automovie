# Conventions

These conventions apply to `packages/`, and every public SDK follows them without exception.

## Names

Prefix top-level public names with `AutoMovie` and the owning package's name in PascalCase, as in `AutoMovieEngine`, unless the package's `AGENTS.md` sets another prefix.

Use camelCase for methods and utility functions, and PascalCase for React components. Prefix interfaces and other public object contracts with `I`. Prefix a union whose members are all object types with `I` too; a string-literal union keeps its plain name.

## Layout

- Put public declarations in `packages/*/src/<topic>/<name>.ts`.
- Put private code and types in `packages/*/src/<topic>/<folder>/<name>.ts`.
- Route re-exports between folders through their `index.ts` files.

Group public SDK operations in classes or namespaces, with one namespace block per owner. Put related methods and types directly on their owner or in a separate named owner.

## Declarations

- Annotate variable, parameter and return types.
- Declare named functions with `function` and write each signature once.

A curried arrow may infer its function type; annotate its parameters and final return type.

Name object types. Give each object variant in a union a named interface with a literal discriminant, and use `type` for a new tag. Discriminate a success or failure result by a `success` boolean. When several variants share one `success` value, also tag each of them with `type`.

Put each public union variant in its own file and export it from its topic. Refer to exported types by their owning declaration.

Write a string-literal union plainly, as `"a" | "b"`, never derived from a tuple such as `(typeof NAMES)[number]`.

## Legacy forms

Keep no legacy, deprecated or compatibility form, since AutoMovie has never been released. Replace an old form and migrate its readers in the same change.

## Inputs

Trust declared types; callers match the contract.

- Never test a typed value for its type, shape or `NaN`.
- Never reject `Infinity`, which IEEE 754 gives a limit meaning.
  - An empty three.js `Box3` holds infinite bounds by design.
- Decode external bytes or text by their grammar alone.
- Never test decoded numbers for `NaN` or `Infinity`.

Branch at runtime only to:

- narrow a declared union;
- choose an integer-dependent calculation;
- enforce a domain condition the types cannot express.

## Algorithms

Each algorithm has one owner, so search for it before writing a helper.

Port each algorithm whole from its paper or from MIT, BSD, Apache-2.0, zlib or ISC source. Invent none: every answer is in a paper or open source. Copy no source under any other license. Keep the upstream reference and required attribution beside the adapted source.

## Public SDK

Model a new SDK operation on the API of an open-source library that solves the same problem, adapted to these conventions. Never design one from scratch.

Export every SDK operation and its types from its package's entry point. Land the interface before the implementation, so callers can compose against it first. Tag each part not yet implemented with `@todo` in its JSDoc; lint's `evidence/todo` rule then fails the build until it is implemented.

## Comments

Write JSDoc under the [writing rules](../prompting/documentation.md). The reader already sees the name, type and signature: write only what they leave open. Keep a sentence within 25 words and a block within 8 lines, citations aside.

### Public JSDoc

Give each public declaration one sentence of what it does, in the author's terms, such as a hand, a step or a lean. Add a line only for:

- a nearer owner, where this one is the wrong choice;
- a unit, frame, range or default the type leaves open;
- a refusal whose fix its axis does not show;
- the source of a ported algorithm.

Give a member a noun phrase with its unit, and nothing when its name and type say it all. Write no example, rationale, restated type, list of what a result holds, or mention of a campaign, work in progress or internal declaration.

### Private comments

Private declarations need no Evidence. Give each one sentence in `/** */` of what it does, then only what its signature omits: a unit, a frame, an invariant, the reason for an unusual approach or a source.
