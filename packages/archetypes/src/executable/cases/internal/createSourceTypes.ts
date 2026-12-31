import type { ISourceModule } from "./ISourceModule";
import type { ISourceNode } from "./ISourceNode";
import type { ISourcePlace } from "./ISourcePlace";
import { findSourceName } from "./findSourceName";
import { groupFor } from "./groupFor";

/**
 * Reads names, fields and literals out of written types and constant tables.
 *
 * It evaluates no code. A type or a value that only running code could decide
 * contributes nothing.
 */
export function createSourceTypes(
  load: (path: string) => ISourceModule | null,
): {
  /** Follows names, assertions and members to the written value of a constant. */
  readonly value: (place: ISourcePlace) => ISourcePlace | null;

  /** Entries of a constant object, spreads included. */
  readonly entries: (place: ISourcePlace) => ReadonlyMap<string, ISourcePlace>;

  /** Every string, number or boolean literal a type admits, as text. */
  readonly literals: (place: ISourcePlace) => ReadonlySet<string>;

  /** The same literals as the values they are, with both values of a boolean. */
  readonly choices: (place: ISourcePlace) => ReadonlySet<Choice>;

  /** Fields of an object type, each with every type written for it. */
  readonly fields: (place: ISourcePlace) => ReadonlyMap<string, ISourcePlace[]>;

  /**
   * The fields of each member of a union by itself, or of the one object type. A field has to
   * satisfy every type written for it.
   */
  readonly forms: (place: ISourcePlace) => readonly Form[];
} {
  const active: Set<ISourceNode> = new Set();
  const at = (place: ISourcePlace, node: unknown): ISourcePlace => ({
    ...place,
    node: node as ISourceNode,
  });

  /** Runs `read` unless the same node is already being read. */
  function once<T>(node: ISourceNode, empty: T, read: () => T): T {
    if (active.has(node)) return empty;
    active.add(node);
    try {
      return read();
    } finally {
      active.delete(node);
    }
  }

  function keyOf(node: ISourceNode): string {
    return String(node["name"] ?? node["value"]);
  }

  function value(place: ISourcePlace): ISourcePlace | null {
    const { node } = place;
    switch (node.type) {
      case "TSAsExpression":
      case "TSSatisfiesExpression":
      case "TSNonNullExpression":
      case "ParenthesizedExpression":
        return value(at(place, node["expression"]));
      case "VariableDeclarator":
        return node["init"] === null
          ? null
          : once(node, null, () => value(at(place, node["init"])));
      case "Identifier":
      case "TSQualifiedName": {
        const found: ISourcePlace | null = findSourceName(load, node, place);
        if (found !== null) return found === place ? null : value(found);
        return node.type === "TSQualifiedName"
          ? member(place, node["left"], node["right"])
          : null;
      }
      case "MemberExpression": {
        const found: ISourcePlace | null = findSourceName(load, node, place);
        return found === null
          ? member(place, node["object"], node["property"])
          : value(found);
      }
      case "CallExpression": {
        const callee = node["callee"] as ISourceNode;
        return callee.type === "MemberExpression" &&
          keyOf(callee["object"] as ISourceNode) === "Object" &&
          keyOf(callee["property"] as ISourceNode) === "freeze"
          ? value(at(place, (node["arguments"] as ISourceNode[])[0]))
          : place;
      }
      default:
        return place;
    }
  }

  function member(
    place: ISourcePlace,
    owner: unknown,
    key: unknown,
  ): ISourcePlace | null {
    const found: ISourcePlace | undefined = entries(at(place, owner)).get(
      keyOf(key as ISourceNode),
    );
    return found === undefined ? null : value(found);
  }

  function entries(place: ISourcePlace): ReadonlyMap<string, ISourcePlace> {
    const all: Map<string, ISourcePlace> = new Map();
    const object: ISourcePlace | null = value(place);
    if (object?.node.type !== "ObjectExpression") return all;
    for (const property of object.node["properties"] as ISourceNode[]) {
      if (property.type === "SpreadElement") {
        for (const [key, each] of entries(at(object, property["argument"])))
          all.set(key, each);
      } else if (property["computed"] !== true)
        all.set(
          keyOf(property["key"] as ISourceNode),
          at(object, property["value"]),
        );
    }
    return all;
  }

  /** What a type reference stands for, with its arguments bound. */
  function target(place: ISourcePlace): ISourcePlace | null {
    const { node } = place;
    const name = (node["typeName"] ?? node["expression"]) as ISourceNode;
    const found: ISourcePlace | null = findSourceName(load, name, place);
    if (found === null) return null;
    const written: ISourceNode[] = arguments_(node);
    const declared: ISourceNode[] =
      ((found.node["typeParameters"] as ISourceNode | null | undefined)?.[
        "params"
      ] as ISourceNode[] | undefined) ?? [];
    if (declared.length === 0) return found;
    const bound: Map<string, ISourcePlace> = new Map(found.bound);
    declared.forEach((parameter, index) => {
      const given: unknown = written[index] ?? parameter["default"];
      if (given === null || given === undefined) return;
      bound.set(
        keyOf(parameter["name"] as ISourceNode),
        at(index < written.length ? place : found, given),
      );
    });
    return { ...found, bound };
  }

  function arguments_(node: ISourceNode): ISourceNode[] {
    return ((node["typeArguments"] as ISourceNode | null | undefined)?.[
      "params"
    ] as ISourceNode[] | undefined) ?? [];
  }

  function utility(node: ISourceNode): string {
    const name = (node["typeName"] ?? node["expression"]) as ISourceNode;
    return name.type === "Identifier" ? keyOf(name) : "";
  }

  function literals(place: ISourcePlace): ReadonlySet<string> {
    return new Set([...admitted(place, [true])].map(String));
  }

  function choices(place: ISourcePlace): ReadonlySet<Choice> {
    return admitted(place, [true, false]);
  }

  /** @param flags What a boolean counts as. */
  function admitted(
    place: ISourcePlace,
    flags: readonly boolean[],
  ): ReadonlySet<Choice> {
    const { node } = place;
    const read = (child: unknown): ReadonlySet<Choice> =>
      admitted(at(place, child), flags);
    const all = (sets: readonly ReadonlySet<Choice>[]): ReadonlySet<Choice> =>
      new Set(sets.flatMap((set) => [...set]));
    switch (node.type) {
      case "Literal":
        return node["value"] === null
          ? new Set()
          : new Set([node["value"] as Choice]);
      case "TSLiteralType":
        return read(node["literal"]);
      case "TSBooleanKeyword":
        return new Set(flags);
      case "TSUnionType":
        return all((node["types"] as ISourceNode[]).map(read));
      case "TSParenthesizedType":
        return read(node["typeAnnotation"]);
      case "TSConditionalType":
        return all([read(node["trueType"]), read(node["falseType"])]);
      case "TSTemplateLiteralType": {
        const quasis = node["quasis"] as { value: { cooked: string } }[];
        return new Set(
          (node["types"] as ISourceNode[]).reduce<string[]>(
            (heads, type, index) =>
              heads.flatMap((head) =>
                [...read(type)].map(
                  (each) => head + each + quasis[index + 1]!.value.cooked,
                ),
              ),
            [quasis[0]!.value.cooked],
          ),
        );
      }
      case "TemplateLiteral":
        return (node["expressions"] as ISourceNode[]).length > 0
          ? new Set()
          : new Set([
            (node["quasis"] as { value: { cooked: string } }[])[0]!.value.cooked,
          ]);
      case "TSTypeAliasDeclaration":
        return once(node, new Set<Choice>(), () => read(node["typeAnnotation"]));
      case "TSTypeOperator": {
        if (node["operator"] !== "keyof") return read(node["typeAnnotation"]);
        return new Set(fields(at(place, node["typeAnnotation"])).keys());
      }
      case "TSIndexedAccessType": {
        const index = node["indexType"] as ISourceNode;
        const object = at(place, node["objectType"]);
        if (index.type === "TSNumberKeyword") {
          const array: ISourcePlace | null = value(entity(object));
          return array?.node.type === "ArrayExpression"
            ? all(
              (array.node["elements"] as ISourceNode[]).map((each) =>
                written(at(array, each), flags),
              ),
            )
            : new Set();
        }
        const table: ReadonlyMap<string, ISourcePlace[]> = fields(object);
        return all(
          [...read(index)].flatMap((key) =>
            (table.get(String(key)) ?? []).map((each) => admitted(each, flags)),
          ),
        );
      }
      case "TSTypeReference": {
        const parameters: ISourceNode[] = arguments_(node);
        switch (utility(node)) {
          case "Exclude": {
            const removed: ReadonlySet<Choice> = read(parameters[1]);
            return new Set([...read(parameters[0])].filter((x) => !removed.has(x)));
          }
          case "Extract": {
            const kept: ReadonlySet<Choice> = read(parameters[1]);
            return new Set([...read(parameters[0])].filter((x) => kept.has(x)));
          }
          case "NonNullable":
          case "Readonly":
            return read(parameters[0]);
          default: {
            const found: ISourcePlace | null = target(place);
            return found === null ? new Set() : admitted(found, flags);
          }
        }
      }
      case "Identifier":
      case "MemberExpression":
      case "TSAsExpression":
        return written(place, flags);
      default:
        return new Set();
    }
  }

  /** Literals of a constant's written value. */
  function written(
    place: ISourcePlace,
    flags: readonly boolean[],
  ): ReadonlySet<Choice> {
    const found: ISourcePlace | null = value(place);
    return found?.node.type === "Literal" || found?.node.type === "TemplateLiteral"
      ? admitted(found, flags)
      : new Set();
  }

  /** The value a `typeof` type names. */
  function entity(place: ISourcePlace): ISourcePlace {
    const { node } = place;
    if (node.type === "TSParenthesizedType")
      return entity(at(place, node["typeAnnotation"]));
    return node.type === "TSTypeQuery" ? at(place, node["exprName"]) : place;
  }

  function fields(place: ISourcePlace): ReadonlyMap<string, ISourcePlace[]> {
    const { node } = place;
    const all: Map<string, ISourcePlace[]> = new Map();
    const add = (more: ReadonlyMap<string, readonly ISourcePlace[]>): void => {
      for (const [key, types] of more) {
        const group = groupFor(all, key);
        for (const type of types) group.push(type);
      }
    };
    const read = (child: unknown): ReadonlyMap<string, ISourcePlace[]> =>
      fields(at(place, child));
    const members = (list: readonly ISourceNode[]): void => {
      for (const each of list) {
        if (each.type !== "TSPropertySignature" || each["computed"] === true)
          continue;
        const type = each["typeAnnotation"] as ISourceNode | null;
        if (type !== null)
          groupFor(all, keyOf(each["key"] as ISourceNode)).push(at(place, type["typeAnnotation"]));
      }
    };
    switch (node.type) {
      case "TSParenthesizedType":
        return read(node["typeAnnotation"]);
      case "TSTypeOperator":
        return node["operator"] === "readonly"
          ? read(node["typeAnnotation"])
          : all;
      case "TSUnionType":
      case "TSIntersectionType":
        for (const type of node["types"] as ISourceNode[]) add(read(type));
        return all;
      case "TSConditionalType":
        add(read(node["trueType"]));
        add(read(node["falseType"]));
        return all;
      case "TSTypeLiteral":
        members(node["members"] as ISourceNode[]);
        return all;
      case "TSTypeAliasDeclaration":
        return once(node, all, () => read(node["typeAnnotation"]));
      case "TSInterfaceDeclaration":
        once(node, undefined, () => {
          for (const base of (node["extends"] ?? []) as ISourceNode[])
            add(read(base));
          members((node["body"] as ISourceNode)["body"] as ISourceNode[]);
          return undefined;
        });
        return all;
      case "TSMappedType": {
        const constraint: unknown =
          node["constraint"] ??
            (node["typeParameter"] as ISourceNode | undefined)?.["constraint"];
        for (const key of literals(at(place, constraint)))
          all.set(key, [at(place, node["typeAnnotation"])]);
        return all;
      }
      case "TSIndexedAccessType": {
        const table = read(node["objectType"]);
        for (const key of literals(at(place, node["indexType"])))
          for (const each of table.get(key) ?? []) add(fields(each));
        return all;
      }
      case "TSTypeQuery":
      case "Identifier":
      case "MemberExpression":
      case "TSAsExpression":
      case "ObjectExpression":
        for (const [key, each] of entries(entity(place))) all.set(key, [each]);
        return all;
      case "TSInterfaceHeritage":
      case "TSTypeReference": {
        const parameters: ISourceNode[] = arguments_(node);
        switch (utility(node)) {
          case "Partial":
          case "Required":
          case "Readonly":
          case "NonNullable":
            return read(parameters[0]);
          case "Pick": {
            const kept: ReadonlySet<string> = literals(at(place, parameters[1]));
            return new Map([...read(parameters[0])].filter(([key]) => kept.has(key)));
          }
          case "Omit": {
            const removed: ReadonlySet<string> = literals(at(place, parameters[1]));
            return new Map([...read(parameters[0])].filter(([key]) => !removed.has(key)));
          }
          case "Record":
            for (const key of literals(at(place, parameters[0])))
              all.set(key, [at(place, parameters[1])]);
            return all;
          default: {
            const found: ISourcePlace | null = target(place);
            return found === null ? all : fields(found);
          }
        }
      }
      default:
        return all;
    }
  }

  function forms(place: ISourcePlace): readonly Form[] {
    const { node } = place;
    const read = (child: unknown): readonly Form[] => forms(at(place, child));
    const mark = (list: readonly Form[], required: boolean): readonly Form[] =>
      list.map((form) =>
        new Map([...form].map(([key, field]) => [key, { ...field, required }])));
    const members = (list: readonly ISourceNode[]): Form => {
      const own: Map<string, IField> = new Map();
      for (const each of list) {
        const type = each["typeAnnotation"] as ISourceNode | null | undefined;
        if (each.type === "TSPropertySignature" && each["computed"] !== true && type)
          own.set(keyOf(each["key"] as ISourceNode), {
            types: [at(place, type["typeAnnotation"])],
            required: each["optional"] !== true,
          });
      }
      return own;
    };
    switch (node.type) {
      case "TSParenthesizedType":
        return read(node["typeAnnotation"]);
      case "TSTypeOperator":
        return node["operator"] === "readonly" ? read(node["typeAnnotation"]) : [NONE];
      case "TSUnionType":
        return (node["types"] as ISourceNode[]).flatMap(read);
      case "TSConditionalType":
        return [...read(node["trueType"]), ...read(node["falseType"])];
      case "TSIntersectionType":
        return (node["types"] as ISourceNode[]).map(read).reduce(joinForms, [NONE]);
      case "TSTypeLiteral":
        return [members(node["members"] as ISourceNode[])];
      case "TSTypeAliasDeclaration":
        return once(node, [NONE], () => read(node["typeAnnotation"]));
      case "TSInterfaceDeclaration":
        return once(node, [NONE], () =>
          [
            ...((node["extends"] ?? []) as ISourceNode[]).map(read),
            [members((node["body"] as ISourceNode)["body"] as ISourceNode[])],
          ].reduce(joinForms, [NONE]));
      case "TSMappedType": {
        const parameter = node["typeParameter"] as ISourceNode | undefined;
        const name: string = keyOf((node["key"] ?? parameter?.["name"]) as ISourceNode);
        const own: Map<string, IField> = new Map();
        for (const key of literals(at(place, node["constraint"] ?? parameter?.["constraint"]))) {
          const literal = { type: "Literal", start: node.start, value: key };
          const bound = new Map(place.bound).set(name, at(place, literal));
          own.set(key, {
            types: [{ ...place, bound, node: node["typeAnnotation"] as ISourceNode }],
            required: !node["optional"],
          });
        }
        return [own];
      }
      case "TSIndexedAccessType": {
        const keys: ReadonlySet<string> = literals(at(place, node["indexType"]));
        return read(node["objectType"]).flatMap((form) =>
          [...keys].flatMap((key) => (form.get(key)?.types ?? []).flatMap(forms)));
      }
      case "TSInterfaceHeritage":
      case "TSTypeReference": {
        const parameters: ISourceNode[] = arguments_(node);
        switch (utility(node)) {
          case "Partial":
            return mark(read(parameters[0]), false);
          case "Required":
            return mark(read(parameters[0]), true);
          case "Readonly":
          case "NonNullable":
            return read(parameters[0]);
          case "Pick":
          case "Omit": {
            const named: ReadonlySet<string> = literals(at(place, parameters[1]));
            const keeps: boolean = utility(node) === "Pick";
            return read(parameters[0]).map((form) =>
              new Map([...form].filter(([key]) => named.has(key) === keeps)));
          }
          case "Record":
            return [table(place, true)];
          default: {
            const found: ISourcePlace | null = target(place);
            return found === null ? [NONE] : forms(found);
          }
        }
      }
      default:
        return [table(place, false)];
    }
  }

  function table(place: ISourcePlace, required: boolean): Form {
    return new Map([...fields(place)].map(([key, types]) => [key, { types, required }]));
  }

  return { value, entries, literals, choices, fields, forms };
}

type Choice = string | number | boolean;

/** One field of a form. */
interface IField {
  readonly types: readonly ISourcePlace[];
  readonly required: boolean;
}

type Form = ReadonlyMap<string, IField>;

const NONE: Form = new Map();

/** Every form of the one with every form of the other. */
function joinForms(left: readonly Form[], right: readonly Form[]): readonly Form[] {
  return left.flatMap((a) =>
    right.map((b) => {
      const both: Map<string, IField> = new Map(a);
      for (const [key, field] of b) {
        const known: IField | undefined = both.get(key);
        both.set(key, known === undefined ? field : {
          types: [...known.types, ...field.types],
          required: known.required || field.required,
        });
      }
      return both;
    }));
}
