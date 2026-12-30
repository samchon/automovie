/**
 * Extracting a bound operation or accessor still keeps its request alive.
 * Record those functions without invoking a lazy family or projection.
 */
export function markHandle(handles: WeakSet<object>, handle: object): void {
  handles.add(handle);
  for (const key of Reflect.ownKeys(handle)) {
    const slot: PropertyDescriptor = Object.getOwnPropertyDescriptor(handle, key)!;
    if (typeof slot.value === "function") handles.add(slot.value);
    if (slot.get) handles.add(slot.get);
    if (slot.set) handles.add(slot.set);
  }
}
