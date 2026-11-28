# Conventions

These conventions apply to `packages/`.

## Names

Use PascalCase for top-level public names with the owning package in the prefix, as in `AutoMovieEngine`. Only `@automovie/interface` omits the package name.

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

## Inputs

Trust declared types. Callers match the contract, so runtime checks of a typed value only clutter the code.

- Never test a typed value for its type, shape or `NaN`.
- Never reject `Infinity`. IEEE 754 gives it a limit meaning, as three.js does for an empty `Box3`.
- Branch at runtime only to narrow a declared union, to choose an integer-dependent calculation or to enforce a domain condition the types cannot express.
- Decode external bytes or text by their grammar alone. Do not test the decoded numbers for `NaN` or `Infinity`.

## Comments

[Documentation](../documentation/SKILL.md) applies to all JSDoc.

Keep upstream references next to the code that uses them.

### Public JSDoc

Document public declarations and public members with JSDoc.

Open public SDK JSDoc with a brief, standalone summary of the contract. In later paragraphs, preserve details callers need to use it correctly, including applicable constraints, units, defaults, observable effects and failure conditions.

Readers can scan the summary to find the right API, then use the details to call it correctly.

### Private comments

Private declarations need neither JSDoc nor Evidence.

Use ordinary comments to explain non-obvious logic and why it takes that approach. Record the assumptions and invariants future changes must preserve.

These comments help maintainers preserve decisions the code does not reveal.
