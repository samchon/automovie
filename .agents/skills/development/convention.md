# Conventions

These conventions apply to `packages/`.

## Names

Prefix top-level public names with `AutoMovie` and the owning package's name in PascalCase, as in `AutoMovieEngine`, unless the package's `AGENTS.md` sets another prefix.

Use camelCase for methods and utility functions, and PascalCase for React components. Prefix interfaces and other public object contracts with `I`.

## Layout

- Put public declarations in `packages/*/src/<topic>/<name>.ts`.
- Put private code and types in `packages/*/src/<topic>/<folder>/<name>.ts`.
- Route re-exports between folders through their `index.ts` files.

Group public SDK operations in classes or namespaces. Use one namespace block per owner. Put related methods and types directly on their owner or in a separate named owner.

## Declarations

- Put exports above private declarations.
- Annotate variable, parameter, and return types.
- Declare named functions with `function` and write each signature once.

Rare curried arrows may infer the function type. Annotate their parameters and final return type.

Name object types. Give each object variant in a union a named interface with a literal discriminant. Use `type` for a new tag. Discriminate a success or failure result by a `success` boolean. When several variants share one `success` value, also tag each of them with `type`.

Put each public union variant in its own file and export it from its topic. Refer to exported types by their owning declaration.

## Inputs

Trust declared types. Callers match the contract, so runtime checks of a typed value only clutter the code.

- Never test a typed value for its type, shape or `NaN`.
- Never reject `Infinity`, which IEEE 754 gives a limit meaning.
- Decode external bytes or text by their grammar alone.
- Never test decoded numbers for `NaN` or `Infinity`.

An empty three.js `Box3`, for example, holds infinite bounds by design. Branch at runtime only to narrow a declared union, to choose an integer-dependent calculation or to enforce a domain condition the types cannot express.

## Algorithms

Each algorithm has one owner, so search for it before writing a helper.

Port each algorithm whole from its paper or from MIT, BSD, Apache-2.0, zlib or ISC source. Invent none, and copy no source under any other license. Keep the upstream reference and required attribution with the adapted source.

## Comments

[Documentation](../documentation/SKILL.md) applies to all JSDoc.

Keep upstream references next to the code that uses them.

### Public JSDoc

Document public declarations and public members with JSDoc.

Open public SDK JSDoc with a brief, standalone summary of the contract. In later paragraphs, preserve details callers need to use it correctly, including applicable constraints, units, defaults, observable effects and failure conditions.

Readers can scan the summary to find the right API, then use the details to call it correctly.

An API that authors compose, such as the motion authoring owners and their contracts, must be usable from its JSDoc alone. Write each public item in the author's terms, such as a hand, a step or a lean, rather than the solver's, and state:

- what it does, in one plain sentence;
- when to use it, and the nearer owner where it is the wrong choice;
- each input's unit, frame, range and default, naming the default's key;
- what its result claims, such as channels, events and reported defaults;
- each refusal's kind and axis, with the fix the caller applies;
- what skill and seed change in its output, if anything;
- the paper, standard or algorithm it follows.

Write it as finished documentation that names no campaign, work in progress or internal declaration. To check it, give a fresh agent only the JSDoc and the shipped skills and have it write a use the repository lacks. Each place the agent stalls or guesses is a documentation defect.

### Private comments

Private declarations need neither JSDoc nor Evidence.

Use ordinary comments to explain non-obvious logic and why it takes that approach. Record the assumptions and invariants future changes must preserve.

These comments help maintainers preserve decisions the code does not reveal.
