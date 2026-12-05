# Conventions

These conventions apply to `packages/`, and every public SDK follows them without exception. Moved, split and renamed code meets them too: remove each construct they forbid in the same change.

## Names

Prefix top-level public names with `AutoMovie` and the owning package's name in PascalCase, unless the package's `AGENTS.md` sets another prefix.

Use camelCase for methods and utility functions, and PascalCase for React components. Prefix interfaces and other public object contracts with `I`. Prefix a union whose members are all object types with `I` too; a string-literal union keeps its plain name.

## Layout

- Put public declarations in `packages/*/src/<topic>/<name>.ts`.
- Put package-private code and types in `packages/*/src/internal/`.
- Route re-exports between folders through their `index.ts` files.

Group public SDK operations in classes or namespaces, with one namespace block per owner. Put related methods and types directly on their owner or in a separate named owner.

A public operation only delegates to package-private functions, which hold all its logic. Declare package-private code as plain functions, constants and types, one declaration per file. Group them in no namespace, class or exported object, such as a `*Data` object of helpers and tables. Organize `src/internal/` by the algorithms and data its functions share, never as a copy of the public tree.

## Declarations

- Annotate variable, parameter and return types.
- Declare named functions with `function` and write each signature once.

A curried arrow may infer its function type; annotate its parameters and final return type.

Name object types. Give each object variant in a union a named interface with a literal discriminant, and use `type` for a new tag. Discriminate a success or failure result by a `success` boolean. When several variants share one `success` value, also tag each of them with `type`.

Put each public union variant in its own file and export it from its topic. Refer to exported types by their owning declaration.

Write a string-literal union plainly, never derived from a tuple.

## Legacy forms

Keep no legacy, deprecated or compatibility form, since AutoMovie has never been released. Replace an old form and migrate its readers in the same change.

## Inputs

Trust declared types; callers match the contract.

- Never test a typed value for its type, shape or `NaN`.
- Never reject `Infinity`.
- Decode external bytes or text by their grammar alone.
- Never test decoded numbers for `NaN` or `Infinity`.

Branch at runtime only to:

- narrow a declared union;
- choose an integer-dependent calculation;
- enforce a domain condition the types cannot express.

## Algorithms

Each algorithm has one owner, so search for it before writing a helper.

Port each algorithm whole, including the tables its source precomputes, from its paper or from MIT, BSD, Apache-2.0, zlib or ISC source. Research an optimization by reading the open-source implementation of the same primitive along its code paths, down to its primitives, solver and core architecture. Never substitute a keyword search for that reading. Invent none: every answer is in a paper or open source. Adopt a more correct, standard or general algorithm even when it runs no faster. Copy no source under any other license. Keep the upstream reference and required attribution beside the adapted source.

## Public SDK

Model a new SDK operation on the API of an open-source library that solves the same problem, adapted to these conventions. Never design one from scratch.

Export every SDK operation and its types from its package's entry point. Land the interface before the implementation, so callers can compose against it first. Tag each part not yet implemented with `@todo` in its JSDoc; lint's `evidence/todo` rule then fails the build until it is implemented.

## Comments

Write JSDoc under the [writing rules](../prompting/documentation.md).

Open with one short line. After a blank line, detail only what the name, type and signature leave unsaid.

Private declarations take the same form and need no Evidence.

## Tooling

Work on the whole repository only with the editor, git, search tools, TypeScript and the repository's scripts. Write no Python or other non-TypeScript script, even for a bulk edit.
