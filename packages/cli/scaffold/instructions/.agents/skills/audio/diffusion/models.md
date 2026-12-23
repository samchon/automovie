# Audio models

Follow [model choice](../../production/model-choice.md) for the role below. Check rights under [source choice](../acquisition.md#source-choice).

## Speech

| Need | Look for |
| --- | --- |
| A new voice from a description | Voice design, with the traits kept apart from the preview text |
| An existing voice on new lines | Reference cloning in the required language |
| Continued delivery | Continuation from reference audio with its transcript |
| An exact reading | Pronunciation and duration controls |
| An acted line | Delivery instructions, or an emotion reference apart from the voice reference |
| An exchange | One request that binds each speaker to a voice and takes turns |
| A performance already recorded | Voice conversion that keeps its timing |

Check the language coverage of the exact checkpoint.

A model that recognizes speech, or offers only its own speakers, cannot clone a reference.

## Effects and ambience

| Need | Look for |
| --- | --- |
| One effect | A text-to-sound model with a duration control |
| A steady bed | Looping or continuation |
| Sound for a finished picture | Video input |

Count requested repetitions in the returned audio.

## Music

Look for the control the score needs, such as a section plan, tempo, duration, instrumental output, lyrics, stems or continuation. Check which request mode offers it.
