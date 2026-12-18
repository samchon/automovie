import type { ITorchTensor } from "./ITorchTensor";

/**
 * Read a PyTorch checkpoint written by `torch.save`.
 *
 * The file is an uncompressed zip of one `data.pkl` and one entry per tensor
 * storage (PyTorch `torch/serialization.py`, `_save`). Only the pickle opcodes
 * a weights-only checkpoint writes are read. Any other opcode, global or
 * compression throws.
 *
 * @param bytes The whole file.
 * @returns The saved value. Dictionaries come back as maps, tuples and lists
 *   as arrays and tensors as {@link ITorchTensor}.
 */
export function readTorchCheckpoint(bytes: Buffer): unknown {
  const entries: Map<string, Buffer> = readStoredZip(bytes);
  const main: string | undefined = [...entries.keys()].find(
    (name: string): boolean => name.endsWith("/data.pkl"),
  );
  if (main === undefined) throw new Error("The checkpoint lacks data.pkl.");
  const folder: string = main.slice(0, -"data.pkl".length);
  return unpickle(entries.get(main)!, (key: string): Buffer => {
    const data: Buffer | undefined = entries.get(`${folder}data/${key}`);
    if (data === undefined) throw new Error(`The checkpoint lacks storage ${key}.`);
    return data;
  });
}

/** Every stored entry of a zip file, by name. */
function readStoredZip(bytes: Buffer): Map<string, Buffer> {
  let end: number = bytes.length - 22;
  while (end >= 0 && bytes.readUInt32LE(end) !== 0x06054b50) --end;
  if (end < 0) throw new Error("The checkpoint is not a zip file.");
  const entries: Map<string, Buffer> = new Map();
  const count: number = bytes.readUInt16LE(end + 10);
  let at: number = bytes.readUInt32LE(end + 16);
  for (let i: number = 0; i < count; ++i) {
    if (bytes.readUInt32LE(at) !== 0x02014b50)
      throw new Error("The checkpoint's zip directory is damaged.");
    const method: number = bytes.readUInt16LE(at + 10);
    const size: number = bytes.readUInt32LE(at + 24);
    const nameLength: number = bytes.readUInt16LE(at + 28);
    const local: number = bytes.readUInt32LE(at + 42);
    const name: string = bytes.toString("utf8", at + 46, at + 46 + nameLength);
    if (method !== 0) throw new Error(`Checkpoint entry ${name} is compressed.`);
    const start: number =
      local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
    entries.set(name, bytes.subarray(start, start + size));
    at += 46 + nameLength + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
  }
  return entries;
}

/** A global the pickle names, with the arguments it is later called on. */
interface IGlobal {
  global: string;
}

interface IStorage {
  data: Float32Array | Float64Array | BigInt64Array;
}

function unpickle(
  bytes: Buffer,
  storage: (key: string) => Buffer,
): unknown {
  const mark: symbol = Symbol("mark");
  const stack: unknown[] = [];
  const memo: Map<number, unknown> = new Map();
  let at: number = 0;
  const sinceMark = (): unknown[] => {
    const start: number = stack.lastIndexOf(mark);
    const items: unknown[] = stack.splice(start + 1);
    stack.pop();
    return items;
  };
  const line = (): string => {
    const stop: number = bytes.indexOf(10, at);
    const text: string = bytes.toString("utf8", at, stop);
    at = stop + 1;
    return text;
  };
  for (;;) {
    const code: string = String.fromCharCode(bytes[at++]!);
    switch (code) {
      case "\x80":
        ++at;
        break;
      case "}":
        stack.push(new Map());
        break;
      case "]":
      case ")":
        stack.push([]);
        break;
      case "(":
        stack.push(mark);
        break;
      case "N":
        stack.push(null);
        break;
      case "\x88":
        stack.push(true);
        break;
      case "\x89":
        stack.push(false);
        break;
      case "K":
        stack.push(bytes[at]!);
        ++at;
        break;
      case "M":
        stack.push(bytes.readUInt16LE(at));
        at += 2;
        break;
      case "J":
        stack.push(bytes.readInt32LE(at));
        at += 4;
        break;
      case "G":
        stack.push(bytes.readDoubleBE(at));
        at += 8;
        break;
      case "X": {
        const length: number = bytes.readUInt32LE(at);
        stack.push(bytes.toString("utf8", at + 4, at + 4 + length));
        at += 4 + length;
        break;
      }
      case "c":
        stack.push({ global: `${line()}.${line()}` } satisfies IGlobal);
        break;
      case "q":
        memo.set(bytes[at]!, stack.at(-1));
        ++at;
        break;
      case "r":
        memo.set(bytes.readUInt32LE(at), stack.at(-1));
        at += 4;
        break;
      case "h":
        stack.push(memo.get(bytes[at]!));
        ++at;
        break;
      case "j":
        stack.push(memo.get(bytes.readUInt32LE(at)));
        at += 4;
        break;
      case "t":
        stack.push(sinceMark());
        break;
      case "\x85":
        stack.push(stack.splice(-1));
        break;
      case "\x86":
        stack.push(stack.splice(-2));
        break;
      case "\x87":
        stack.push(stack.splice(-3));
        break;
      case "s": {
        const [key, value]: unknown[] = stack.splice(-2);
        (stack.at(-1) as Map<unknown, unknown>).set(key, value);
        break;
      }
      case "u": {
        const items: unknown[] = sinceMark();
        const map = stack.at(-1) as Map<unknown, unknown>;
        for (let i: number = 0; i < items.length; i += 2)
          map.set(items[i], items[i + 1]);
        break;
      }
      case "a": {
        const item: unknown = stack.pop();
        (stack.at(-1) as unknown[]).push(item);
        break;
      }
      case "e": {
        const items: unknown[] = sinceMark();
        (stack.at(-1) as unknown[]).push(...items);
        break;
      }
      case "Q": {
        const [, type, key]: unknown[] = stack.pop() as unknown[];
        stack.push(view((type as IGlobal).global, storage(key as string)));
        break;
      }
      case "R": {
        const args: unknown[] = stack.pop() as unknown[];
        stack.push(call((stack.pop() as IGlobal).global, args));
        break;
      }
      case ".":
        return stack.pop();
      default:
        throw new Error(
          `Unsupported pickle opcode 0x${code.charCodeAt(0).toString(16)} at ${at - 1}.`,
        );
    }
  }
}

function view(type: string, bytes: Buffer): IStorage {
  const copy: ArrayBuffer = new Uint8Array(bytes).buffer;
  if (type === "torch.FloatStorage") return { data: new Float32Array(copy) };
  if (type === "torch.DoubleStorage") return { data: new Float64Array(copy) };
  if (type === "torch.LongStorage") return { data: new BigInt64Array(copy) };
  throw new Error(`Unsupported checkpoint storage ${type}.`);
}

function call(name: string, args: unknown[]): unknown {
  if (name === "collections.OrderedDict") return new Map();
  if (name === "torch.serialization._get_layout") return args[0];
  if (name === "torch.Size") return args[0];
  if (name === "torch._utils._rebuild_tensor_v2") {
    const [storage, offset, shape, stride] = args as [
      IStorage,
      number,
      number[],
      number[],
    ];
    const count: number = shape.reduce((a: number, b: number): number => a * b, 1);
    const values: Float64Array = new Float64Array(count);
    for (let i: number = 0; i < count; ++i) {
      let rest: number = i;
      let from: number = offset;
      for (let d: number = shape.length - 1; d >= 0; --d) {
        from += (rest % shape[d]!) * stride[d]!;
        rest = Math.floor(rest / shape[d]!);
      }
      values[i] = Number(storage.data[from]);
    }
    return { shape, values, indices: null } satisfies ITorchTensor;
  }
  if (name === "torch._utils._rebuild_sparse_tensor") {
    const [layout, [indices, values, shape]] = args as [
      string,
      [ITorchTensor, ITorchTensor, number[]],
    ];
    if (layout !== "torch.sparse_coo")
      throw new Error(`Unsupported sparse layout ${String(layout)}.`);
    const count: number = values.values.length;
    return {
      shape,
      values: values.values,
      indices: shape.map(
        (_: number, d: number): Float64Array =>
          indices.values.subarray(d * count, (d + 1) * count),
      ),
    } satisfies ITorchTensor;
  }
  throw new Error(`Unsupported checkpoint global ${name}.`);
}
