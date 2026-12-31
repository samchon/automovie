# Mix the soundtrack

For a contact without `sound.source`, derive the sound from the contacting materials. Leave other events without a source silent. Report their film times in one finding per event kind.

## Room response

Use one reverberation bus and tail per room. Set the send level separately for each sound.

- Trace early reflections only for events in rooms with declared faces.
- Use the room's reflection order, including zero, or first order if omitted.
- Include later reflections in the tail.

Keep the direct sound of spoken lines and cues. When they use a room, add reverberation without early reflections.

## Filters

Prepare filter and band kernels once per distinct set of inputs across sources and chunks in [each mix](../mission/work.md#preparation-lifetime).

[Verify kernel sharing](verify.md#reuse).

## Mastering

Apply one master gain and limit the signal. Adjust the gain only while measured loudness falls outside the plan's tolerance.
