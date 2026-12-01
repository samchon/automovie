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

Write JSDoc under the [writing rules](../prompting/documentation.md).

Every comment, public or private, says nothing its type, name or signature says. A member whose name and type say it all gets at most a noun phrase with its unit. Keep each sentence within 25 words. Give a block over 12 lines only for content a reader would lose without it.

### Public JSDoc

Document public declarations and public members with JSDoc. Open public SDK JSDoc with a brief, standalone summary of the contract, then give the details its [meaningful documentation](../contracts/development/common.md#meaningful-documentation) item asks for.

Write it concisely and exactly for the AI agents that call the SDK. An API that authors compose, such as the motion authoring owners and their contracts, must be usable from its JSDoc alone. Write each public item in the author's terms, such as a hand, a step or a lean, rather than the solver's, and state only what applies:

- what it does, in one plain sentence;
- when to use it, and the nearer owner where it is the wrong choice;
- each input's unit, frame, range and default, naming the default's key;
- what its result claims, such as channels, events and reported defaults;
- each refusal's kind and axis, with the fix the caller applies;
- what skill and seed change in its output, if anything;
- the paper, standard or algorithm it follows.

Write it as finished documentation that names no campaign, work in progress or internal declaration.

To check it, give a fresh agent only the JSDoc and the shipped skills, and have it write a use the repository lacks. Each place the agent stalls or guesses is a documentation defect.

### Private comments

Private declarations need no Evidence, but carry terse JSDoc in `/** */`, not a `/* */` block listing parameters. Open with one sentence of what it does. Then add only what the signature and names omit, such as unit, frame, range, why this approach, an invariant or a source. Write no line that restates a name or type, no history, no narration and no example the types make redundant.
